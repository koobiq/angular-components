import { hasModifierKey } from '@angular/cdk/keycodes';
import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    Directive,
    effect,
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
import { KbqTreeSelect } from '@koobiq/components/tree-select';
import { KbqInlineEditPlaceholder, type KbqInlineEditValue } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

/** Trigger display for the tree-select view template. */
class KbqInlineEditTreeSelectViewState extends KbqInlineEditViewState {
    private treeSelect: KbqTreeSelect | null = null;

    readonly multiSelection = signal(false);

    attach(treeSelect: KbqTreeSelect): void {
        this.treeSelect = treeSelect;
        this.multiSelection.set(treeSelect.multiSelection);
    }

    /** Single-selection label. */
    triggerText(value: unknown): string {
        if (value == null || value === '') return '';

        return this.labelOf(value) ?? '';
    }

    /** Multiple or multiline labels. */
    triggerLabels(value: unknown): { label: string; track: string }[] {
        if (!Array.isArray(value) || value.length === 0) return [];

        return value.flatMap((item, index) => {
            const label = this.labelOf(item);

            if (label === null) return [];

            return [{ label, track: `${index}:${label}` }];
        });
    }

    private labelOf(value: unknown): string | null {
        const treeControl = this.treeSelect?.tree()?.treeControl;

        if (!treeControl) return null;

        const node = treeControl.hasValue(value as string);

        return node !== undefined ? treeControl.getViewValue(node) : null;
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
    providers: [{ provide: KbqInlineEditViewStateToken, useClass: KbqInlineEditTreeSelectViewState }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTreeSelectView {
    readonly state = inject(KbqInlineEditViewStateToken) as KbqInlineEditTreeSelectViewState;

    readonly view = viewChild.required<TemplateRef<unknown>>('view');
}

/**
 * Default View Mode for a `kbq-tree-select` inside `kbq-inline-edit`.
 * The tree select keeps `formControlName` / `formControl` and projected `kbq-tree-selection` children.
 * This directive only registers the view.
 */
@Directive({
    selector: 'kbq-tree-select[kbqInlineEditTreeSelect]',
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditTreeSelectView }]
})
export class KbqInlineEditTreeSelect extends KbqInlineEditPresetDirective implements OnInit {
    private readonly treeSelect = inject(KbqTreeSelect, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly directiveInjector = inject(Injector);
    private readonly document = inject(DOCUMENT);

    /** Escape closes the tree panel only. Committing that close would save the arrow-highlighted node. */
    private panelClosedByEscape = false;

    /** Tab closes the tree panel and leaves the field. Inline edit's Tab handler saves and moves the focus. */
    private panelClosedByTab = false;

    /** Ctrl or Cmd+Enter closed the panel first, so the commit waits until the panel is gone. */
    private commitOnPanelClose = false;

    /** Control value at the moment edit mode opened. Arrows write through `autoSelect` before Escape. */
    private valueAtEditStart: unknown;

    /** Edit mode ended on its own. The panel close that follows must not commit. */
    private leavingEdit = false;

    constructor() {
        super();

        effect(() => {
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
                { injector: this.directiveInjector }
            );

            onCleanup(() => renderRef.destroy());
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        (this.state as KbqInlineEditTreeSelectViewState).attach(this.treeSelect);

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

                    // Closing the panel first keeps its origin visible until the exit animation ends.
                    // Switching mode straight away hides the trigger and the panel jumps to the corner.
                    if (this.treeSelect.panelOpen) {
                        this.commitOnPanelClose = true;
                        this.treeSelect.close();
                    } else {
                        this.inlineEdit.commit();
                    }

                    return;
                }

                if (event.key === 'Tab' && !hasModifierKey(event, 'ctrlKey', 'metaKey', 'altKey')) {
                    if (this.treeSelect.panelOpen) this.panelClosedByTab = true;

                    return;
                }

                if (event.key !== 'Escape' || !this.treeSelect.panelOpen) return;

                this.panelClosedByEscape = true;
                event.preventDefault();
                event.stopPropagation();
                control.setValue(this.valueAtEditStart);
                // The panel closes first; edit mode ends once it has detached. Hiding the trigger while the
                // panel is still leaving makes the panel re-position against a zero-sized origin.
                this.treeSelect.close();
            });

        this.treeSelect.openedChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((open) => {
            if (open) return;

            if (this.panelClosedByEscape) {
                this.panelClosedByEscape = false;
                this.leavingEdit = false;
                this.inlineEdit.mode.set('view');

                return;
            }

            if (this.panelClosedByTab) {
                this.panelClosedByTab = false;
                this.leavingEdit = false;

                return;
            }

            if (this.commitOnPanelClose) {
                this.commitOnPanelClose = false;
                this.leavingEdit = false;

                if (this.inlineEdit.mode() === 'edit') {
                    this.inlineEdit.commit();

                    // A rejected or pending value keeps the editor open. Reopen the panel so the tree stays usable.
                    if (this.inlineEdit.mode() === 'edit' && !this.treeSelect.panelOpen) {
                        this.treeSelect.open();
                    }
                }

                return;
            }

            if (this.leavingEdit) {
                this.leavingEdit = false;

                return;
            }

            if (!this.treeSelect.multiSelection && this.inlineEdit.mode() === 'edit') {
                this.inlineEdit.commit();
            }
        });

        this.registerView({
            read: () => current() as KbqInlineEditValue,
            write: (value) => control.setValue(value),
            compare: sameTreeSelection,
            enter: 'modifier'
        });
    }

    /** Value to restore when Escape cancels an edit. Arrays are copied so later edits do not alias it. */
    private openedValue(): unknown {
        const value = this.ngControl?.control?.value;

        return Array.isArray(value) ? [...value] : value;
    }
}
