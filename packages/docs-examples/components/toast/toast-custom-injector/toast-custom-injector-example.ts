import { ChangeDetectionStrategy, Component, inject, InjectionToken, Injector, type Signal } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqLink } from '@koobiq/components/link';
import { KBQ_TOAST_FACTORY, KbqToastComponent, KbqToastService, KbqToastStyle } from '@koobiq/components/toast';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { type ExampleTranslation, TRANSLATIONS } from './l10n';

const TOAST_CONSUMER_CONTEXT = new InjectionToken<Signal<ExampleTranslation>>('TOAST_CONSUMER_CONTEXT');

@Component({
    selector: 'toast-custom-injector-content',
    imports: [KbqLink],
    template: `
        <div class="kbq-toast__content">
            <div class="kbq-toast__header">
                <div class="kbq-toast__title">{{ data.title }}</div>
            </div>
            <div class="kbq-toast__caption">{{ context().providerValue }}</div>
            <div class="kbq-toast__actions">
                <a kbqLink pseudo (click)="close()">{{ context().close }}</a>
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class CustomInjectorToastComponent extends KbqToastComponent {
    protected readonly context = inject(TOAST_CONSUMER_CONTEXT);
}

@Component({
    selector: 'toast-custom-injector-trigger',
    imports: [KbqButtonModule],
    template: `
        <div class="demo-block">
            <button kbq-button class="example-button" type="button" (click)="showToast()">
                {{ t().showToast }}
            </button>
        </div>
    `,
    providers: [
        {
            provide: TOAST_CONSUMER_CONTEXT,
            useFactory: () => injectTranslation(TRANSLATIONS)
        }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ToastCustomInjectorTrigger {
    private readonly toastService = inject(KbqToastService);
    private readonly injector = inject(Injector);
    protected readonly t = inject(TOAST_CONSUMER_CONTEXT);

    showToast(): void {
        // The caller owns `injector` and must keep it alive until the toast is destroyed, including its exit animation.
        this.toastService.showWithOptions(
            {
                style: KbqToastStyle.Contrast,
                title: this.t().title
            },
            {
                duration: 0,
                injector: this.injector
            }
        );
    }
}

/**
 * @title Toast custom injector
 */
@Component({
    selector: 'toast-custom-injector-example',
    imports: [ToastCustomInjectorTrigger],
    template: `
        <toast-custom-injector-trigger />
    `,
    providers: [
        { provide: KBQ_TOAST_FACTORY, useValue: CustomInjectorToastComponent },
        KbqToastService
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToastCustomInjectorExample {}
