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
import { KbqBadge } from '@koobiq/components/badge';
import { runCompareWith } from '@koobiq/components/core';
import { KbqSelect } from '@koobiq/components/select';
import { KbqInlineEditPlaceholder } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

/** Placeholder, empty label, and option lookup for the select view template. */
class KbqInlineEditSelectViewState extends KbqInlineEditViewState {
    private select: KbqSelect | null = null;

    readonly multiple = signal(false);

    attach(select: KbqSelect): void {
        this.select = select;
        this.multiple.set(select.multiple);
    }

    label(value: unknown): string | null {
        if (value == null || value === '') return null;

        return this.labelOf(value);
    }

    items(value: unknown): { label: string; track: string }[] {
        if (!Array.isArray(value) || value.length === 0) return [];

        return value.flatMap((item, index) => {
            const label = this.labelOf(item);

            if (label === null) return [];

            return [{ label, track: `${index}:${label}` }];
        });
    }

    private labelOf(value: unknown): string | null {
        const select = this.select;

        if (!select) return null;

        const match = select.options.find((option) => runCompareWith(select.compareWith(), option.value, value));

        return match?.viewValue ?? null;
    }
}

/** Default View Mode of `kbqInlineEditSelect`. Not a preset: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-select-view',
    imports: [KbqBadge, KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            @if (state.multiple()) {
                <div class="kbq-inline-edit-select__badges">
                    @for (item of state.items(value); track item.track) {
                        <kbq-badge>{{ item.label }}</kbq-badge>
                    } @empty {
                        <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
                    }
                </div>
            } @else if (state.label(value); as label) {
                <span class="kbq-inline-edit-select__text">{{ label }}</span>
            } @else {
                <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
            }
        </ng-template>
    `,
    providers: [{ provide: KbqInlineEditViewStateToken, useClass: KbqInlineEditSelectViewState }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditSelectView {
    readonly state = inject(KbqInlineEditViewStateToken) as KbqInlineEditSelectViewState;

    readonly view = viewChild.required<TemplateRef<unknown>>('view');
}

/**
 * Default View Mode for a `kbq-select` inside `kbq-inline-edit`.
 * The select keeps `formControlName` / `formControl` and projected `kbq-option` children.
 * This directive only registers the view.
 */
@Directive({
    selector: 'kbq-select[kbqInlineEditSelect]',
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditSelectView }]
})
export class KbqInlineEditSelect extends KbqInlineEditPresetDirective implements OnInit {
    private readonly select = inject(KbqSelect, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });

    constructor() {
        super();

        effect(() => {
            this.state.placeholder.set(this.select.placeholder() ?? '');
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        (this.state as KbqInlineEditSelectViewState).attach(this.select);

        const selection = this.select.selectionChange.subscribe(() => {
            if (!this.select.multiple) this.inlineEdit.commit();
        });

        this.destroyRef.onDestroy(() => selection.unsubscribe());

        this.registerView(
            () => current(),
            (value) => control.setValue(value),
            {
                compare: (left, right) => runCompareWith(this.select.compareWith(), left, right)
            }
        );
    }
}
