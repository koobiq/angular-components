import {
    type AfterViewInit,
    ApplicationRef,
    ChangeDetectionStrategy,
    Component,
    type ComponentRef,
    createComponent,
    DestroyRef,
    effect,
    type ElementRef,
    inject,
    Renderer2,
    viewChild
} from '@angular/core';
import {
    KbqDynamicTranslationHelper,
    type KbqDynamicTranslationHelperSlot
} from '@koobiq/components/dynamic-translation';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Dynamic-translation with dynamic component creation
 */
@Component({
    selector: 'dynamic-translation-with-dynamic-component-creation-example',
    template: `
        <div #container></div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DynamicTranslationWithDynamicComponentCreationExample implements AfterViewInit {
    private readonly applicationRef = inject(ApplicationRef);
    private readonly destroyRef = inject(DestroyRef);
    private readonly renderer = inject(Renderer2);

    private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');

    private componentRef: ComponentRef<KbqDynamicTranslationHelper> | null = null;
    private renderedText: string | null = null;

    protected readonly t = injectTranslation(TRANSLATIONS);

    constructor() {
        this.destroyRef.onDestroy(() => this.componentRef?.destroy());

        effect(() => {
            const text = this.t().registered;

            if (this.renderedText !== null && this.renderedText !== text) {
                this.mount(text);
            }
        });
    }

    ngAfterViewInit(): void {
        this.mount(this.t().registered);
    }

    private mount(text: string): void {
        this.componentRef?.destroy();
        this.renderedText = text;

        const container = this.container().nativeElement;

        // Clear any prerendered child before attaching the hydrated dynamic component.
        while (container.firstChild) {
            this.renderer.removeChild(container, container.firstChild);
        }

        this.componentRef = this.createElement(text, [{ name: 'bold', tag: 'b' }]);
        this.renderer.appendChild(container, this.componentRef.location.nativeElement);
    }

    private createElement(
        text: string,
        slots: KbqDynamicTranslationHelperSlot[]
    ): ComponentRef<KbqDynamicTranslationHelper> {
        const componentRef = createComponent(KbqDynamicTranslationHelper, {
            environmentInjector: this.applicationRef.injector
        });

        componentRef.setInput('text', text);
        componentRef.setInput('slots', slots);
        this.applicationRef.attachView(componentRef.hostView);
        componentRef.changeDetectorRef.detectChanges();

        return componentRef;
    }
}
