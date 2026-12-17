import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    type ComponentRef,
    createComponent,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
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
import { KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqInlineEdit, KbqInlineEditPlaceholder, type KbqInlineEditViewContext } from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Placeholder and empty label the textarea view template reads. */
class KbqInlineEditTextareaViewState {
    readonly placeholder = signal('');
    readonly empty = signal('');
}

/** Default View Mode of `kbqInlineEditTextarea`. Not a preset: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-textarea-view',
    imports: [KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            @if (text(value); as shown) {
                <span class="kbq-inline-edit-textarea__text">{{ shown }}</span>
            } @else {
                <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
            }
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTextareaView {
    readonly state = inject(KbqInlineEditTextareaViewState);

    readonly view = viewChild.required<TemplateRef<unknown>>('view');

    protected text(value: unknown): string {
        return typeof value === 'string' && value.length ? value : '';
    }
}

/**
 * Default View Mode for a multiline textarea inside `kbq-inline-edit`.
 * The textarea keeps `formControlName`. This directive only registers the view.
 */
@Directive({
    selector: 'textarea[kbqInlineEditTextarea]',
    hostDirectives: [KbqLocaleOverridesDirective]
})
export class KbqInlineEditTextarea implements OnInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly elementRef = inject<ElementRef<HTMLTextAreaElement>>(ElementRef);
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    private readonly state = new KbqInlineEditTextareaViewState();
    private viewRef: ComponentRef<KbqInlineEditTextareaView> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditTextareaView, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditTextareaViewState, useValue: this.state }],
                parent: this.injector
            })
        });
        this.destroyRef.onDestroy(() => this.viewRef?.destroy());

        effect(() => this.state.empty.set(this.locale().empty));
        afterRenderEffect(() => this.state.placeholder.set(this.elementRef.nativeElement.placeholder));
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control || !this.viewRef) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        this.viewRef.changeDetectorRef.detectChanges();

        const release = this.inlineEdit.registerPreset(
            this.viewRef.instance.view() as TemplateRef<KbqInlineEditViewContext>,
            () => (typeof current() === 'string' ? current() : ''),
            (value) => control.setValue(value)
        );

        this.destroyRef.onDestroy(release);
    }
}
