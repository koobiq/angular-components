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

/** Placeholder and empty label the text view template reads. */
class KbqInlineEditTextViewState {
    readonly placeholder = signal('');
    readonly empty = signal('');
}

/** Default View Mode of `kbqInlineEditText`. Not a preset: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-text-view',
    imports: [KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            @if (text(value); as shown) {
                <span class="kbq-inline-edit-input__text">{{ shown }}</span>
            } @else {
                <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
            }
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTextView {
    readonly state = inject(KbqInlineEditTextViewState);

    readonly view = viewChild.required<TemplateRef<unknown>>('view');

    protected text(value: unknown): string {
        if (typeof value === 'string') return value.length ? value : '';

        if (typeof value === 'number' && Number.isFinite(value)) return String(value);

        return '';
    }
}

/**
 * Default View Mode for a single-line input inside `kbq-inline-edit`.
 * The input keeps `formControlName`. This directive only registers the view.
 */
@Directive({
    selector: 'input[kbqInlineEditText]',
    hostDirectives: [KbqLocaleOverridesDirective]
})
export class KbqInlineEditText implements OnInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    private readonly state = new KbqInlineEditTextViewState();
    private viewRef: ComponentRef<KbqInlineEditTextView> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditTextView, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditTextViewState, useValue: this.state }],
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
