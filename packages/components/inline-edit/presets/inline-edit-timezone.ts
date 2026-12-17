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
import { runCompareWith } from '@koobiq/components/core';
import { KbqTimezoneSelect } from '@koobiq/components/timezone';
import { KbqInlineEditPlaceholder, type KbqInlineEditValue } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

/** Option lookup for the timezone select view template. */
class KbqInlineEditTimezoneViewState extends KbqInlineEditViewState {
    private select: KbqTimezoneSelect | null = null;

    attach(select: KbqTimezoneSelect): void {
        this.select = select;
    }

    label(value: unknown): string | null {
        if (value == null || value === '') return null;

        const select = this.select;

        if (!select) return null;

        const match = select.options.find((option) => runCompareWith(select.compareWith(), option.value, value));

        return match?.viewValue ?? null;
    }
}

/** Default View Mode of `kbqInlineEditTimezone`. Not a preset: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-timezone-view',
    imports: [KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            @if (state.label(value); as label) {
                <span class="kbq-inline-edit-timezone__text">{{ label }}</span>
            } @else {
                <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
            }
        </ng-template>
    `,
    providers: [{ provide: KbqInlineEditViewStateToken, useClass: KbqInlineEditTimezoneViewState }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTimezoneView {
    readonly state = inject(KbqInlineEditViewStateToken) as KbqInlineEditTimezoneViewState;

    readonly view = viewChild.required<TemplateRef<unknown>>('view');
}

/**
 * Default View Mode for a `kbq-timezone-select` inside `kbq-inline-edit`.
 * The select keeps `formControlName` / `formControl` and projected `kbq-timezone-option` children.
 * This directive only registers the view.
 */
@Directive({
    selector: 'kbq-timezone-select[kbqInlineEditTimezone]',
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditTimezoneView }]
})
export class KbqInlineEditTimezone extends KbqInlineEditPresetDirective implements OnInit {
    private readonly timezoneSelect = inject(KbqTimezoneSelect, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });

    constructor() {
        super();

        effect(() => {
            this.state.placeholder.set(this.timezoneSelect.placeholder() ?? '');
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        (this.state as KbqInlineEditTimezoneViewState).attach(this.timezoneSelect);

        const selection = this.timezoneSelect.selectionChange.subscribe(() => this.inlineEdit.commit());

        this.destroyRef.onDestroy(() => selection.unsubscribe());

        this.registerView(
            () => current() as KbqInlineEditValue,
            (value) => control.setValue(value),
            {
                compare: (left, right) => runCompareWith(this.timezoneSelect.compareWith(), left, right)
            }
        );
    }
}
