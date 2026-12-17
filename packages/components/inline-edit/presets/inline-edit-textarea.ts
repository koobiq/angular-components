import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    Directive,
    ElementRef,
    inject,
    type OnInit,
    signal,
    type TemplateRef,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqInlineEditPlaceholder } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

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
    providers: [{ provide: KbqInlineEditViewStateToken, useClass: KbqInlineEditViewState }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTextareaView {
    readonly state = inject(KbqInlineEditViewStateToken);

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
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditTextareaView }],
    hostDirectives: [KbqLocaleOverridesDirective]
})
export class KbqInlineEditTextarea extends KbqInlineEditPresetDirective implements OnInit {
    private readonly elementRef = inject<ElementRef<HTMLTextAreaElement>>(ElementRef);
    private readonly ngControl = inject(NgControl, { optional: true, self: true });

    constructor() {
        super();
        afterRenderEffect(() => this.state.placeholder.set(this.elementRef.nativeElement.placeholder));
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));

        this.registerView({
            read: () => (typeof current() === 'string' ? current() : ''),
            write: (value) => control.setValue(value)
        });
    }
}
