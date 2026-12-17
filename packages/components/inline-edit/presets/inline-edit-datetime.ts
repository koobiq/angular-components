import {
    type AfterContentInit,
    ChangeDetectionStrategy,
    Component,
    contentChildren,
    Directive,
    inject,
    signal,
    type TemplateRef,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { merge } from 'rxjs';
import { DateAdapter, KbqAbsoluteLongDateTimePipe, KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqInlineEditPlaceholder, type KbqInlineEditValue } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

/** Default View Mode of `kbqInlineEditDateTime`. Not a preset host: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-datetime-view',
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
class KbqInlineEditDateTimeView<D> {
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter);
    readonly state = inject(KbqInlineEditViewStateToken);

    readonly view = viewChild.required<TemplateRef<unknown>>('view');

    protected datetime(value: unknown): D | null {
        return this.adapter.isDateInstance(value) && this.adapter.isValid(value as D) ? (value as D) : null;
    }
}

/**
 * Default View Mode for a date and a time inside `kbq-inline-edit`.
 * The pickers keep `formControl` / `formControlName`. This directive only registers the view.
 */
@Directive({
    selector: '[kbqInlineEditDateTime]',
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditDateTimeView }],
    hostDirectives: [KbqLocaleOverridesDirective]
})
export class KbqInlineEditDateTime extends KbqInlineEditPresetDirective implements AfterContentInit {
    private readonly adapter = inject(DateAdapter);

    private readonly ngControls = contentChildren(NgControl, { descendants: true });

    ngAfterContentInit(): void {
        const projected = this.ngControls()
            .map((ngControl) => ngControl.control)
            .filter((control): control is NonNullable<typeof control> => control != null);

        const dateControl = projected[0];
        const timeControl = projected[1];

        if (!dateControl || !timeControl) return;

        const current = signal(this.combine(dateControl.value, timeControl.value));
        const idle = { date: dateControl.value, time: timeControl.value };

        const rememberIdle = (): void => {
            if (this.inlineEdit.mode() !== 'view') return;

            idle.date = dateControl.value;
            idle.time = timeControl.value;
        };

        merge(dateControl.valueChanges, timeControl.valueChanges)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                current.set(this.combine(dateControl.value, timeControl.value));
                rememberIdle();
            });

        this.registerView(
            () => current() as KbqInlineEditValue,
            (value) => {
                if (value == null) {
                    dateControl.setValue(idle.date);
                    timeControl.setValue(idle.time);

                    return;
                }

                dateControl.setValue(value);
                timeControl.setValue(value);
            },
            {
                compare: (left, right) => this.sameInstant(left, right),
                incomplete: () => dateControl.value == null || timeControl.value == null
            }
        );
    }

    private sameInstant(left: unknown, right: unknown): boolean {
        if (left == null || right == null) return left == null && right == null;

        if (!this.adapter.isDateInstance(left) || !this.adapter.isDateInstance(right)) return left === right;

        const { adapter } = this;

        return (
            adapter.getYear(left) === adapter.getYear(right) &&
            adapter.getMonth(left) === adapter.getMonth(right) &&
            adapter.getDate(left) === adapter.getDate(right) &&
            adapter.getHours(left) === adapter.getHours(right) &&
            adapter.getMinutes(left) === adapter.getMinutes(right) &&
            adapter.getSeconds(left) === adapter.getSeconds(right) &&
            adapter.getMilliseconds(left) === adapter.getMilliseconds(right)
        );
    }

    private combine(date: unknown, time: unknown): unknown {
        if (date === null || time === null) return null;

        const { adapter } = this;

        return adapter.createDateTime(
            adapter.getYear(date),
            adapter.getMonth(date),
            adapter.getDate(date),
            adapter.getHours(time),
            adapter.getMinutes(time),
            adapter.getSeconds(time),
            adapter.getMilliseconds(time)
        );
    }
}
