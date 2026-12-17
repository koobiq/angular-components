import { hasModifierKey } from '@angular/cdk/keycodes';
import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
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
    untracked,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { fromEvent } from 'rxjs';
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

const sameTreeSelection = (left: KbqInlineEditValue, right: KbqInlineEditValue): boolean => {
    if (Array.isArray(left) || Array.isArray(right)) {
        if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;

        return left.every((item, index) => item === right[index]);
    }

    return Object.is(left, right);
};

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
    private readonly document = inject(DOCUMENT);

    private readonly state = new KbqInlineEditTreeSelectViewState();
    private viewRef: ComponentRef<KbqInlineEditTreeSelectView> | null = null;

    /** Escape closes the tree panel only. Committing that close would save the arrow-highlighted node. */
    private panelClosedByEscape = false;

    /** Control value at the moment edit mode opened. Arrows write through `autoSelect` before Escape. */
    private valueAtEditStart: unknown;

    /** Edit mode ended on its own. The panel close that follows must not commit. */
    private leavingEdit = false;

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

        // Arrow keys are routed to the tree only while the panel is open (`panelKeydownHandler`). Open once per
        // edit session after the inline-edit overlay has projected the control; inline-edit also calls `open()`, but
        // that can run before the tree is ready to attach its panel.
        effect((onCleanup) => {
            if (this.inlineEdit.mode() !== 'edit') {
                this.leavingEdit = true;

                if (this.treeSelect.panelOpen) {
                    this.treeSelect.close();
                }

                return;
            }

            this.leavingEdit = false;
            this.valueAtEditStart = this.openedValue();

            const renderRef = afterNextRender(
                () => {
                    untracked(() => {
                        if (this.inlineEdit.mode() !== 'edit' || this.treeSelect.panelOpen) return;

                        this.treeSelect.open();
                    });
                },
                { injector: this.injector }
            );

            onCleanup(() => renderRef.destroy());
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control || !this.viewRef) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        this.state.attach(this.treeSelect);
        this.viewRef.changeDetectorRef.detectChanges();

        // Single select writes the active node on ArrowUp/ArrowDown (`autoSelect`). Committing that
        // `selectionChange` closed edit mode on the first arrow, so the tree never received the next one.
        // The choice is confirmed when the panel closes (Enter or a click). Escape cancels the edit: the
        // tree panel swallows the key, so the inline edit would otherwise keep the arrow-written value.
        fromEvent<KeyboardEvent>(this.document, 'keydown', { capture: true })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                if (this.inlineEdit.mode() !== 'edit') return;

                // The tree panel is a nested overlay, so inline edit ignores Enter that lands there.
                // Ctrl/Cmd+Enter still saves, the same way a textarea does, and does not confirm the highlighted node.
                if (event.key === 'Enter' && hasModifierKey(event, 'ctrlKey', 'metaKey')) {
                    event.preventDefault();
                    event.stopPropagation();
                    this.inlineEdit.commit();

                    return;
                }

                if (event.key !== 'Escape' || !this.treeSelect.panelOpen) return;

                this.panelClosedByEscape = true;
                event.preventDefault();
                event.stopPropagation();
                control.setValue(this.valueAtEditStart);
                this.inlineEdit.mode.set('view');
            });

        this.treeSelect.openedChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((open) => {
            if (open || this.treeSelect.multiSelection) return;

            if (this.panelClosedByEscape || this.leavingEdit) {
                this.panelClosedByEscape = false;
                this.leavingEdit = false;

                return;
            }

            if (this.inlineEdit.mode() === 'edit') {
                this.inlineEdit.commit();
            }
        });

        const release = this.inlineEdit.registerPreset(
            this.viewRef.instance.view() as TemplateRef<KbqInlineEditViewContext>,
            () => current() as KbqInlineEditValue,
            (value) => control.setValue(value),
            { compare: sameTreeSelection, enter: 'modifier' }
        );

        this.destroyRef.onDestroy(release);
    }

    /** Value to restore when Escape cancels an edit. Arrays are copied so later edits do not alias it. */
    private openedValue(): unknown {
        const value = this.ngControl?.control?.value;

        return Array.isArray(value) ? [...value] : value;
    }
}
