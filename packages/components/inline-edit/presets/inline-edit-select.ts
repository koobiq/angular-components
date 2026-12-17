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
import { KbqBadge } from '@koobiq/components/badge';
import { KbqLocaleOverridesDirective, runCompareWith } from '@koobiq/components/core';
import { KbqSelect } from '@koobiq/components/select';
import { KbqInlineEdit, KbqInlineEditPlaceholder, type KbqInlineEditViewContext } from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Placeholder, empty label, and option lookup for the select view template. */
class KbqInlineEditSelectViewState {
    private select: KbqSelect | null = null;

    readonly placeholder = signal('');
    readonly empty = signal('');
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
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditSelectView {
    readonly state = inject(KbqInlineEditSelectViewState);

    readonly view = viewChild.required<TemplateRef<unknown>>('view');
}

/**
 * Default View Mode for a `kbq-select` inside `kbq-inline-edit`.
 * The select keeps `formControlName` / `formControl` and projected `kbq-option` children.
 * This directive only registers the view.
 */
@Directive({
    selector: 'kbq-select[kbqInlineEditSelect]'
})
export class KbqInlineEditSelect implements OnInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly select = inject(KbqSelect, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    private readonly state = new KbqInlineEditSelectViewState();
    private viewRef: ComponentRef<KbqInlineEditSelectView> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditSelectView, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditSelectViewState, useValue: this.state }],
                parent: this.injector
            })
        });
        this.destroyRef.onDestroy(() => this.viewRef?.destroy());

        effect(() => {
            this.state.empty.set(this.locale().empty);
            this.state.placeholder.set(this.select.placeholder() ?? '');
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control || !this.viewRef) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        this.state.attach(this.select);
        this.viewRef.changeDetectorRef.detectChanges();

        const selection = this.select.selectionChange.subscribe(() => {
            if (!this.select.multiple) this.inlineEdit.commit();
        });

        this.destroyRef.onDestroy(() => selection.unsubscribe());

        const release = this.inlineEdit.registerPreset(
            this.viewRef.instance.view() as TemplateRef<KbqInlineEditViewContext>,
            () => current(),
            (value) => control.setValue(value),
            {
                compare: (left, right) => runCompareWith(this.select.compareWith(), left, right)
            }
        );

        this.destroyRef.onDestroy(release);
    }
}
