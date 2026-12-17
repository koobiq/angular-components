import {
    type ComponentRef,
    createComponent,
    DestroyRef,
    effect,
    EnvironmentInjector,
    inject,
    InjectionToken,
    Injector,
    type Signal,
    signal,
    type TemplateRef,
    type Type
} from '@angular/core';
import { KbqLocaleOverridesDirective } from '@koobiq/components/core';
import {
    KbqInlineEdit,
    type KbqInlineEditPresetOptions,
    type KbqInlineEditValue,
    type KbqInlineEditViewContext
} from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Placeholder and empty label a preset view template reads. */
export class KbqInlineEditViewState {
    readonly placeholder = signal('');
    readonly empty = signal('');
}

/** State of the detached preset view. The view provides its own class under this token. */
export const KbqInlineEditViewStateToken = new InjectionToken<KbqInlineEditViewState>('KbqInlineEditViewState');

/** View component a preset directive creates. The directive provides the class under this token. */
export const KbqInlineEditViewType = new InjectionToken<Type<KbqInlineEditPresetView>>('KbqInlineEditViewType');

/** View component a preset directive creates only to hold its `ng-template`. The view provides its own state. */
export interface KbqInlineEditPresetView {
    state: KbqInlineEditViewState;
    view: Signal<TemplateRef<unknown>>;
}

/**
 * Shared preset host. The directive provides `KbqInlineEditViewType`; the view provides its own state.
 */
export abstract class KbqInlineEditPresetDirective<TState extends KbqInlineEditViewState = KbqInlineEditViewState> {
    protected readonly destroyRef = inject(DestroyRef);
    protected readonly inlineEdit = inject(KbqInlineEdit);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly viewType = inject(KbqInlineEditViewType);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    protected readonly viewRef: ComponentRef<KbqInlineEditPresetView>;

    /** State instance the view provided under `KbqInlineEditViewStateToken`. */
    protected readonly state: TState;

    constructor() {
        this.viewRef = createComponent(this.viewType, {
            environmentInjector: this.environmentInjector,
            elementInjector: this.injector
        });

        this.state = this.viewRef.injector.get(KbqInlineEditViewStateToken) as TState;
        this.destroyRef.onDestroy(() => this.viewRef.destroy());

        effect(() => {
            this.state.empty.set(this.locale().empty);
        });
    }

    protected registerView(
        read: () => KbqInlineEditValue,
        write: (value: KbqInlineEditValue) => void,
        options?: KbqInlineEditPresetOptions
    ): void {
        this.viewRef.changeDetectorRef.detectChanges();

        const preset = {
            template: this.viewRef.instance.view() as TemplateRef<KbqInlineEditViewContext>,
            read,
            write
        };
        const release = this.inlineEdit.registerPreset(preset, options);

        this.destroyRef.onDestroy(release);
    }
}
