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
import { DateAdapter, KbqAbsoluteLongDateTimePipe, KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqDatetime } from '@koobiq/components/datetime';
import { KbqInlineEditPlaceholder } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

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
    providers: [{ provide: KbqInlineEditViewStateToken, useClass: KbqInlineEditViewState }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditDatetimeControlView<D> {
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter);
    readonly state = inject(KbqInlineEditViewStateToken);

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
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditDatetimeControlView }],
    hostDirectives: [KbqLocaleOverridesDirective]
})
export class KbqInlineEditDatetimeControl extends KbqInlineEditPresetDirective implements OnInit {
    private readonly datetime = inject(KbqDatetime);
    private readonly ngControl = inject(NgControl, { optional: true, self: true });

    constructor() {
        super();

        effect(() => {
            this.state.placeholder.set(this.datetime.placeholder() ?? '');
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
