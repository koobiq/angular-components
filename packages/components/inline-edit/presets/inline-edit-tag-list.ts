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
import { KbqTagList } from '@koobiq/components/tags';
import {
    KbqInlineEdit,
    KbqInlineEditPlaceholder,
    type KbqInlineEditValue,
    type KbqInlineEditViewContext
} from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Placeholder and empty label the tag-list view template reads. */
class KbqInlineEditTagListViewState {
    readonly placeholder = signal('');
    readonly empty = signal('');
}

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
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTagListView {
    readonly state = inject(KbqInlineEditTagListViewState);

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
    hostDirectives: [KbqLocaleOverridesDirective]
})
export class KbqInlineEditTagList implements OnInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly tagList = inject(KbqTagList, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    private readonly state = new KbqInlineEditTagListViewState();
    private viewRef: ComponentRef<KbqInlineEditTagListView> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditTagListView, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditTagListViewState, useValue: this.state }],
                parent: this.injector
            })
        });
        this.destroyRef.onDestroy(() => this.viewRef?.destroy());

        effect(() => {
            this.state.empty.set(this.locale().empty);
            this.state.placeholder.set(this.tagList.placeholder() ?? '');
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control || !this.viewRef) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        this.viewRef.changeDetectorRef.detectChanges();

        const release = this.inlineEdit.registerPreset(
            this.viewRef.instance.view() as TemplateRef<KbqInlineEditViewContext>,
            () => current() as KbqInlineEditValue,
            (value) => control.setValue(Array.isArray(value) ? value : []),
            { compare: sameTags }
        );

        this.destroyRef.onDestroy(release);
    }
}
