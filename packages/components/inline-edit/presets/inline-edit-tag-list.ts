import { hasModifierKey } from '@angular/cdk/keycodes';
import { DOCUMENT } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    contentChild,
    Directive,
    effect,
    ElementRef,
    inject,
    type OnInit,
    Renderer2,
    signal,
    type TemplateRef,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { fromEvent } from 'rxjs';
import { KbqBadge } from '@koobiq/components/badge';
import { KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqTagInput, KbqTagList } from '@koobiq/components/tags';
import { KbqInlineEditPlaceholder, type KbqInlineEditValue } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

/** Default View Mode of `kbqInlineEditTagList`. Not a preset: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-tag-list-view',
    imports: [KbqBadge, KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            <div class="kbq-inline-edit-tag-list__badges">
                @for (item of labels(value); track item.track) {
                    <kbq-badge>{{ item.label }}</kbq-badge>
                } @empty {
                    <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
                }
            </div>
        </ng-template>
    `,
    providers: [{ provide: KbqInlineEditViewStateToken, useClass: KbqInlineEditViewState }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTagListView {
    readonly state = inject(KbqInlineEditViewStateToken);

    readonly view = viewChild.required<TemplateRef<unknown>>('view');

    protected labels(value: unknown): { label: string; track: string }[] {
        if (!Array.isArray(value) || value.length === 0) return [];

        return value.flatMap((item, index) => {
            if (typeof item !== 'string' || item.length === 0) return [];

            return [{ label: item, track: `${index}:${item}` }];
        });
    }
}

const sameTags = (left: KbqInlineEditValue, right: KbqInlineEditValue): boolean => {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;

    return left.every((item, index) => item === right[index]);
};

/**
 * Default View Mode for a `kbq-tag-list` inside `kbq-inline-edit` (tag input or tag autocomplete).
 * The list keeps `formControl` / `formControlName` and projected tags and input.
 * This directive only registers the view.
 */
@Directive({
    selector: 'kbq-tag-list[kbqInlineEditTagList]',
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditTagListView }],
    hostDirectives: [KbqLocaleOverridesDirective]
})
export class KbqInlineEditTagList extends KbqInlineEditPresetDirective implements OnInit {
    private readonly tagList = inject(KbqTagList, { self: true });
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly document = inject(DOCUMENT);
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly renderer = inject(Renderer2);

    private readonly tagInput = contentChild(KbqTagInput, { descendants: true, read: ElementRef });

    constructor() {
        super();

        effect(() => {
            this.state.placeholder.set(this.tagList.placeholder() ?? '');
        });

        effect((onCleanup) => {
            const input = this.tagInput()?.nativeElement as HTMLInputElement | undefined;

            if (!input) return;

            const cleanup = this.renderer.listen(input, 'keydown', (event: KeyboardEvent) =>
                this.onTagInputKeydown(event, input)
            );

            onCleanup(cleanup);
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));

        // Tag input stops Enter, so the overlay never sees Ctrl/Cmd+Enter. Capture runs first and saves,
        // the same way a textarea does, without turning the shortcut into a tag separator.
        fromEvent<KeyboardEvent>(this.document, 'keydown', { capture: true })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                if (this.inlineEdit.mode() !== 'edit') return;

                if (event.key !== 'Enter' || !hasModifierKey(event, 'ctrlKey', 'metaKey')) return;

                if (!(event.target instanceof Node) || !this.elementRef.nativeElement.contains(event.target)) return;

                event.preventDefault();
                event.stopPropagation();
                this.inlineEdit.commit();
            });

        this.registerView({
            read: () => current() as KbqInlineEditValue,
            write: (value) => control.setValue(Array.isArray(value) ? value : []),
            compare: sameTags,
            enter: 'modifier'
        });
    }

    private onTagInputKeydown(event: KeyboardEvent, input: HTMLInputElement): void {
        if (this.inlineEdit.mode() !== 'edit') return;

        if (event.key !== 'Tab' || hasModifierKey(event, 'ctrlKey', 'metaKey', 'altKey')) return;

        // Only the empty input stops propagation in `KbqTagInput`; a non-empty one bubbles to the panel's own Tab handler.
        if (input.value !== '') return;

        this.inlineEdit.handleTabOut(event);
    }
}
