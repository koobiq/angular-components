import { Overlay, type OverlayRef, type ScrollStrategy } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import {
    type AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    inject,
    InjectionToken,
    Injector,
    type TemplateRef,
    viewChild,
    ViewContainerRef
} from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqLink } from '@koobiq/components/link';
import { KbqProgressBarModule } from '@koobiq/components/progress-bar';
import { KbqToastCloseButton, KbqToastComponent } from './toast.component';
import { KbqToastModule } from './toast.module';
import { KBQ_TOAST_FACTORY, type KbqToastContainerComponent, KbqToastService } from './toast.service';
import { KbqToastStyle } from './toast.type';

@Component({
    selector: 'e2e-toast-states',
    imports: [KbqToastModule, KbqIconModule, KbqLink, KbqProgressBarModule],
    template: `
        <div data-testid="e2eScreenshotTarget">
            <ng-template #toastIconTemplate>
                <i kbq-icon="kbq-play_16"></i>
            </ng-template>

            <ng-template #toastTitleTemplate>
                <p>my title my title my title my title my title my title my title my title</p>
            </ng-template>

            <ng-template #toastCaptionTemplate>
                my caption my caption my caption my caption my caption my caption my caption my caption
            </ng-template>

            <ng-template #toastContentTemplate>
                <kbq-progress-bar class="kbq-layout-margin-top-m kbq-layout-margin-bottom-m" [value]="50" />
            </ng-template>

            <ng-template #toastActionsTemplate>
                <button kbqLink type="button">Кнопка 1</button>
                <button kbqLink type="button">Кнопка 1</button>
            </ng-template>

            <kbq-toast-container
                #toastContainer
                style="flex-direction: row; align-self: flex-start; margin-bottom: 8px;"
            />
            <kbq-toast-container #toastContainer2 style="flex-direction: row; align-self: flex-start" />
        </div>
    `,
    styleUrl: '../toast/toast-tokens.scss',
    providers: [
        {
            provide: KBQ_TOAST_FACTORY,
            useFactory: () => KbqToastComponent
        }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eToastStates'
    }
})
export class E2eToastStates implements AfterViewInit {
    toastFactory = inject(KBQ_TOAST_FACTORY);

    readonly toastContainer = viewChild.required<KbqToastContainerComponent>('toastContainer');
    readonly toastContainer2 = viewChild.required<KbqToastContainerComponent>('toastContainer2');
    readonly toastIconTemplate = viewChild.required<TemplateRef<any>>('toastIconTemplate');
    readonly toastTitleTemplate = viewChild.required<TemplateRef<any>>('toastTitleTemplate');
    readonly toastCaptionTemplate = viewChild.required<TemplateRef<any>>('toastCaptionTemplate');
    readonly toastContentTemplate = viewChild.required<TemplateRef<any>>('toastContentTemplate');
    readonly toastActionsTemplate = viewChild.required<TemplateRef<any>>('toastActionsTemplate');

    ngAfterViewInit(): void {
        this.toastContainer().createToast(
            {
                title: 'Contrast title',
                style: KbqToastStyle.Contrast,

                caption: 'Contrast caption',

                content: 'Contrast content'
            },
            this.toastFactory,
            false
        );

        this.toastContainer().createToast(
            {
                title: 'Success title',
                style: KbqToastStyle.Success,

                caption: 'Success caption',

                content: 'Success content'
            },
            this.toastFactory,
            false
        );

        this.toastContainer().createToast(
            {
                title: 'Warning title',
                style: KbqToastStyle.Warning,

                caption: 'Warning caption',

                content: 'Warning content'
            },
            this.toastFactory,
            false
        );

        this.toastContainer().createToast(
            {
                title: 'Error title',
                style: KbqToastStyle.Error,

                caption: 'Error caption',

                content: 'Error content'
            },
            this.toastFactory,
            false
        );

        this.toastContainer2().createToast(
            {
                style: KbqToastStyle.Contrast,
                title: 'Long title Long title Long title Long title Long title Long title Long title Long title',

                caption: 'Long caption Long caption Long caption Long caption Long caption Long caption Long caption',

                content: 'Long content Long content Long content Long content Long content Long content Long content'
            },
            this.toastFactory,
            false
        );

        this.toastContainer2().createToast(
            {
                style: KbqToastStyle.Contrast,
                icon: this.toastIconTemplate(),
                title: this.toastTitleTemplate(),

                caption: this.toastCaptionTemplate(),

                content: this.toastContentTemplate(),
                actions: this.toastActionsTemplate()
            },
            this.toastFactory,
            false
        );
    }
}

/**
 * Drives the real `KbqToastService`, so that the overlay, the stack position, auto-dismissal, the hover pause and
 * the close button are exercised in a browser instead of being bypassed by `E2eToastStates`.
 */
@Component({
    selector: 'e2e-toast-interaction',
    imports: [KbqButtonModule, KbqLink],
    template: `
        <button kbq-button data-testid="e2eShowToast" (click)="show(2000)">Show</button>
        <button kbq-button data-testid="e2eShowStickyToast" (click)="show(0)">Show sticky</button>
        <button kbq-button data-testid="e2eShowLongActionsToast" (click)="showLongActions()">Show long actions</button>
        <ng-template #longActions>
            <button kbqLink type="button" data-testid="e2eToastActionOpen">Open additional details</button>
            <button kbqLink type="button" data-testid="e2eToastActionDismiss">Do not show this again</button>
        </ng-template>
        <button kbq-button data-testid="e2eOpenOverlay" (click)="openOverlay()">Open overlay</button>
        <button
            #closeOnScrollOrigin
            kbq-button
            data-testid="e2eOpenCloseOnScrollOverlay"
            (click)="openCloseOnScrollOverlay()"
        >
            Open close-on-scroll overlay
        </button>
        <button kbq-button data-testid="e2eAnchorOverlayToLastToast" (click)="anchorOverlayToLastToast()">
            Anchor overlay to the last toast
        </button>

        <ng-template #overlayContent>
            <div
                data-testid="e2eOverlay"
                style="width: 50vw; height: 100vh; background: var(--kbq-background-bg-secondary)"
            ></div>
        </ng-template>

        <ng-template #anchoredOverlayContent>
            <div
                data-testid="e2eAnchoredOverlay"
                style="width: 120px; height: 24px; background: var(--kbq-background-bg-secondary)"
            ></div>
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eToastInteraction'
    }
})
export class E2eToastInteraction {
    private readonly toastService = inject(KbqToastService);
    private readonly overlay = inject(Overlay);
    private readonly viewContainerRef = inject(ViewContainerRef);

    private readonly overlayContent = viewChild.required<TemplateRef<unknown>>('overlayContent');
    private readonly anchoredOverlayContent = viewChild.required<TemplateRef<unknown>>('anchoredOverlayContent');
    private readonly longActions = viewChild.required<TemplateRef<unknown>>('longActions');
    private readonly closeOnScrollOrigin = viewChild.required('closeOnScrollOrigin', { read: ElementRef });

    private overlayRef: OverlayRef | null = null;
    private anchoredOverlayRef: OverlayRef | null = null;
    private lastToast: HTMLElement | null = null;

    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.overlayRef?.dispose();
            this.anchoredOverlayRef?.dispose();
        });
    }

    /** Models a tooltip: anchored to its trigger and closed by any scroll outside of it. */
    protected openCloseOnScrollOverlay(): void {
        this.attachAnchoredOverlay(this.closeOnScrollOrigin().nativeElement, this.overlay.scrollStrategies.close());
    }

    /** Models a dropdown opened from the actions of a toast, which slides when a toast above it leaves. */
    protected anchorOverlayToLastToast(): void {
        if (!this.lastToast?.isConnected) {
            return;
        }

        this.attachAnchoredOverlay(this.lastToast, this.overlay.scrollStrategies.reposition());
    }

    private attachAnchoredOverlay(origin: HTMLElement, scrollStrategy: ScrollStrategy): void {
        this.anchoredOverlayRef?.dispose();
        this.anchoredOverlayRef = this.overlay.create({
            positionStrategy: this.overlay
                .position()
                .flexibleConnectedTo(origin)
                .withPositions([{ originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' }]),
            scrollStrategy
        });
        this.anchoredOverlayRef.attach(new TemplatePortal(this.anchoredOverlayContent(), this.viewContainerRef));
    }

    /** Covers the corner of the stack with an overlay opened after the stack's own. */
    protected openOverlay(): void {
        if (this.overlayRef) {
            return;
        }

        this.overlayRef = this.overlay.create({
            positionStrategy: this.overlay.position().global().top('0').right('0')
        });
        this.overlayRef.attach(new TemplatePortal(this.overlayContent(), this.viewContainerRef));
    }

    show(duration: number): void {
        const { ref } = this.toastService.show(
            {
                style: KbqToastStyle.Error,
                title: 'Toast title',
                caption: 'Toast caption'
            },
            duration
        );

        this.lastToast = ref.location.nativeElement;
    }

    protected showLongActions(): void {
        this.toastService.show(
            {
                style: KbqToastStyle.Warning,
                title: 'Toast with long actions',
                caption: 'Caption text for the long-actions case',
                actions: this.longActions()
            },
            0
        );
    }
}

const E2E_CONSUMER_VALUE = new InjectionToken<string>('E2E_CONSUMER_VALUE');

@Component({
    selector: 'e2e-consumer-injector-toast',
    imports: [KbqButtonModule, KbqToastCloseButton],
    template: `
        <div class="kbq-toast__container">
            <div class="kbq-toast__content">
                <div class="kbq-toast__title">{{ data.title }}</div>
                <div class="kbq-toast__caption" data-testid="e2eConsumerToastValue">{{ consumerValue }}</div>
                <div class="kbq-toast__actions">
                    <button
                        kbq-button
                        kbq-toast-close-button
                        type="button"
                        data-testid="e2eConsumerToastClose"
                        (click)="close()"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ConsumerInjectorToast extends KbqToastComponent {
    protected readonly consumerValue = inject(E2E_CONSUMER_VALUE);
}

@Component({
    selector: 'e2e-consumer-injector-trigger',
    imports: [KbqButtonModule],
    template: `
        <button kbq-button type="button" data-testid="e2eShowConsumerToast" (click)="show()">
            Show consumer toast
        </button>
    `,
    providers: [{ provide: E2E_CONSUMER_VALUE, useValue: 'Local consumer value' }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class ConsumerInjectorTrigger {
    private readonly toastService = inject(KbqToastService);
    private readonly injector = inject(Injector);

    protected show(): void {
        this.toastService.showWithOptions(
            { style: KbqToastStyle.Contrast, title: 'Consumer toast' },
            { duration: 0, injector: this.injector }
        );
    }
}

@Component({
    selector: 'e2e-toast-consumer-injector',
    imports: [ConsumerInjectorTrigger],
    template: `
        <e2e-consumer-injector-trigger />
    `,
    providers: [
        { provide: KBQ_TOAST_FACTORY, useValue: ConsumerInjectorToast },
        KbqToastService
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eToastConsumerInjector'
    }
})
export class E2eToastConsumerInjector {}
