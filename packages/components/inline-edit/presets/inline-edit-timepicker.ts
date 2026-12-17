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
import { DateAdapter } from '@koobiq/components/core';
import { KbqTimepicker } from '@koobiq/components/timepicker';
import { KbqInlineEditPlaceholder, type KbqInlineEditValue } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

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
    providers: [{ provide: KbqInlineEditViewStateToken, useClass: KbqInlineEditViewState }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTimepickerView<D> {
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter);
    private readonly timepicker = inject(KbqTimepicker<D>);
    readonly state = inject(KbqInlineEditViewStateToken);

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
    selector: 'input[kbqTimepicker][kbqInlineEditTimepicker]',
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditTimepickerView }]
})
export class KbqInlineEditTimepicker extends KbqInlineEditPresetDirective implements OnInit {
    private readonly timepicker = inject(KbqTimepicker, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });

    constructor() {
        super();

        // `placeholderInput` is only the attribute the consumer set. The format mask stays on the editor.
        effect(() => {
            this.state.placeholder.set(this.timepicker.placeholderInput() ?? '');
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));

        this.registerView({
            read: () => current() as KbqInlineEditValue,
            write: (value) => control.setValue(value)
        });
    }
}
