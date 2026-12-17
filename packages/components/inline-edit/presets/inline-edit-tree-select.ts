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
import { KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqTreeSelect } from '@koobiq/components/tree-select';
import {
    KbqInlineEdit,
    KbqInlineEditPlaceholder,
    type KbqInlineEditValue,
    type KbqInlineEditViewContext
} from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Trigger display for the tree-select view template. */
class KbqInlineEditTreeSelectViewState {
    private treeSelect: KbqTreeSelect | null = null;

    readonly placeholder = signal('');
    readonly empty = signal('');
    readonly multiSelection = signal(false);

    attach(treeSelect: KbqTreeSelect): void {
        this.treeSelect = treeSelect;
        this.multiSelection.set(treeSelect.multiSelection);
    }

    /** Single-selection label. `value` keeps the view in sync with the control. */
    triggerText(value: unknown): string {
        void value;

        return this.treeSelect?.triggerValue ?? '';
    }

    /** Multiple or multiline labels. `value` keeps the view in sync with the control. */
    triggerLabels(value: unknown): { label: string; track: string }[] {
        void value;

        return (this.treeSelect?.triggerValues ?? []).map((item, index) => ({
            label: item.viewValue,
            track: `${index}:${item.viewValue}`
        }));
    }
}

/** Default View Mode of `kbqInlineEditTreeSelect`. Not a preset: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-tree-select-view',
    imports: [KbqBadge, KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            @if (state.multiSelection()) {
                <div class="kbq-inline-edit-select__badges">
                    @for (item of state.triggerLabels(value); track item.track) {
                        <kbq-badge>{{ item.label }}</kbq-badge>
                    } @empty {
                        <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
                    }
                </div>
            } @else if (state.triggerText(value); as text) {
                <span class="kbq-inline-edit-tree-select__text">{{ text }}</span>
            } @else {
                <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
            }
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTreeSelectView {
    readonly state = inject(KbqInlineEditTreeSelectViewState);

    readonly view = viewChild.required<TemplateRef<unknown>>('view');
}

/**
 * Default View Mode for a `kbq-tree-select` inside `kbq-inline-edit`.
 * The tree select keeps `formControlName` / `formControl` and projected `kbq-tree-selection` children.
 * This directive only registers the view.
 */
@Directive({
    selector: 'kbq-tree-select[kbqInlineEditTreeSelect]'
})
export class KbqInlineEditTreeSelect implements OnInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly treeSelect = inject(KbqTreeSelect, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    private readonly state = new KbqInlineEditTreeSelectViewState();
    private viewRef: ComponentRef<KbqInlineEditTreeSelectView> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditTreeSelectView, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditTreeSelectViewState, useValue: this.state }],
                parent: this.injector
            })
        });
        this.destroyRef.onDestroy(() => this.viewRef?.destroy());

        effect(() => {
            this.state.empty.set(this.locale().empty);
            this.state.placeholder.set(this.treeSelect.placeholder() ?? '');
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control || !this.viewRef) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        this.state.attach(this.treeSelect);
        this.viewRef.changeDetectorRef.detectChanges();

        const selection = this.treeSelect.selectionChange.subscribe(() => {
            if (!this.treeSelect.multiSelection) this.inlineEdit.commit();
        });

        this.destroyRef.onDestroy(() => selection.unsubscribe());

        const release = this.inlineEdit.registerPreset(
            this.viewRef.instance.view() as TemplateRef<KbqInlineEditViewContext>,
            () => current() as KbqInlineEditValue,
            (value) => control.setValue(value)
        );

        this.destroyRef.onDestroy(release);
    }
}
