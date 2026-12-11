import {
    type AfterContentInit,
    ChangeDetectionStrategy,
    Component,
    type ComponentRef,
    contentChildren,
    createComponent,
    DestroyRef,
    Directive,
    EnvironmentInjector,
    inject,
    Injector,
    signal,
    type TemplateRef,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl, Validators } from '@angular/forms';
import { merge } from 'rxjs';
import { DateAdapter, KbqAbsoluteLongDateTimePipe, KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqInlineEdit, KbqInlineEditPlaceholder } from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Placeholder and empty label the datetime view template reads. */
class KbqInlineEditDateTimeViewState {
    readonly placeholder = signal('');
    readonly empty = signal('');
}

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
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditDateTimeView<D> {
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter);
    readonly state = inject(KbqInlineEditDateTimeViewState);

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
    hostDirectives: [KbqLocaleOverridesDirective]
})
export class KbqInlineEditDateTime<D = unknown> implements AfterContentInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly adapter = inject<DateAdapter<D>>(DateAdapter);
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    private readonly ngControls = contentChildren(NgControl, { descendants: true });

    private readonly state = new KbqInlineEditDateTimeViewState();
    private viewRef: ComponentRef<KbqInlineEditDateTimeView<D>> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditDateTimeView<D>, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditDateTimeViewState, useValue: this.state }],
                parent: this.injector
            })
        });
        this.destroyRef.onDestroy(() => this.viewRef?.destroy());
    }

    ngAfterContentInit(): void {
        const projected = this.ngControls()
            .map((ngControl) => ngControl.control)
            .filter((control): control is NonNullable<typeof control> => control != null);

        const dateControl = projected[0];
        const timeControl = projected[1];

        if (!dateControl || !timeControl || !this.viewRef) return;

        for (const control of [dateControl, timeControl]) {
            if (!control.hasValidator(Validators.required)) {
                control.addValidators(Validators.required);
                control.updateValueAndValidity({ emitEvent: false });
            }
        }

        const current = signal(this.combine(dateControl.value, timeControl.value));

        merge(dateControl.valueChanges, timeControl.valueChanges)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => current.set(this.combine(dateControl.value, timeControl.value)));

        this.state.empty.set(this.locale().empty);
        this.viewRef.changeDetectorRef.detectChanges();

        this.inlineEdit.registerPreset(this.viewRef.instance.view(), () => {
            const date = dateControl.value;
            const time = timeControl.value;

            if (date === null || time === null) return null;

            return this.combine(date, time);
        });
    }

    private combine(date: D | null, time: D | null): D | null {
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
