import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    Directive,
    inject,
    Injectable,
    InjectionToken,
    Injector,
    input,
    NgZone,
    type OnDestroy,
    TemplateRef,
    ViewContainerRef,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent, Subject, takeUntil } from 'rxjs';
import {
    isHtmlElementOrNull,
    KBQ_TEST_ID_PREFIX,
    KBQ_WINDOW,
    kbqAnimationsDisabled,
    type KbqDefaultSizes,
    kbqInjectNativeElement,
    KbqLocaleOverridesDirective,
    kbqResolveTestId
} from '@koobiq/components/core';
import {
    KbqEmptyState,
    KbqEmptyStateIcon,
    KbqEmptyStateText,
    KbqEmptyStateTitle
} from '@koobiq/components/empty-state';
import { KbqIcon } from '@koobiq/components/icon';
import { KBQ_FILE_UPLOAD_LOCALE_CONFIGURATION } from './file-upload.tokens';
import type { KbqMultipleFileUploadComponent } from './multiple-file-upload.component';
import { KbqDrop } from './primitives';
import type { KbqSingleFileUploadComponent } from './single-file-upload.component';

/** Dropzone overlay content configuration. */
export type KbqDropzoneData = Partial<{
    /** Optional caption text displayed below the title. */
    caption: string;
    /** Visual size of the dropzone empty state content. */
    size: KbqDefaultSizes;
    /** Title text displayed in the dropzone; falls back to localized default. */
    title: string;
    /** Whether focus should be automatically captured when the overlay opens. */
    autoCapture: boolean;
}>;

/** Injection token that can be used to access the data that was passed in to a modal. */
export const KBQ_DROPZONE_DATA = new InjectionToken<KbqDropzoneData>('KbqDropzoneData');

/**
 * Determines if a mouse event occurred outside the viewport boundaries.
 *
 * @internal
 */
export const isOutsideViewport = ({
    event,
    innerWidth,
    innerHeight,
    xAxisMinThreshold,
    yAxisMinThreshold
}: {
    event: MouseEvent;
    innerWidth: number;
    innerHeight: number;
    xAxisMinThreshold: number;
    yAxisMinThreshold: number;
}): boolean => {
    return (
        event.clientX <= xAxisMinThreshold ||
        event.clientY <= yAxisMinThreshold ||
        event.clientX >= innerWidth ||
        event.clientY >= innerHeight
    );
};

/**
 * Service that provides full-screen drag-and-drop overlay functionality.
 */
@Injectable({
    providedIn: 'root'
})
export class KbqFullScreenDropzoneService extends KbqDrop implements OnDestroy {
    private readonly overlay: Overlay = inject(Overlay);
    private readonly window = inject(KBQ_WINDOW);
    private readonly injector = inject(Injector);
    private readonly ngZone = inject(NgZone);

    /** Completely terminates all subscriptions when emitted */
    private readonly dropAbort = new Subject<void>();
    private readonly animationsDisabled = kbqAnimationsDisabled();
    private overlayRef?: OverlayRef;

    ngOnDestroy() {
        // The service is provided per component, and the listeners live on `document.body`: without
        // this they would outlive the component and keep calling `open()` against a disposed view.
        this.dropAbort.next();
        this.dropAbort.complete();
        this.close();
    }

    /**
     * Initializes drag-and-drop event listeners on the document body.
     *
     * @param config - Dropzone configuration
     */
    init(config?: KbqDropzoneData): void {
        // Idempotent: re-initializing with a new configuration replaces the listeners instead of
        // stacking a second set, which would emit `filesDropped` twice for one physical drop.
        this.stop();

        this.ngZone.runOutsideAngular(() => {
            fromEvent<DragEvent>(this.window.document.body, 'dragenter')
                .pipe(
                    filter(() => !this.disabled()),
                    takeUntil(this.dropAbort)
                )
                .subscribe((event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    this.open(config);
                });

            fromEvent<DragEvent>(this.window.document.body, 'dragover')
                .pipe(
                    filter(() => !this.disabled()),
                    takeUntil(this.dropAbort)
                )
                .subscribe((event) => {
                    event.preventDefault();
                    event.stopPropagation();
                });

            fromEvent<DragEvent>(this.window.document.body, 'dragleave')
                .pipe(
                    filter(() => !this.disabled()),
                    takeUntil(this.dropAbort)
                )
                .subscribe((event) => this.onDragLeave(event));

            fromEvent<DragEvent>(this.window.document.body, 'drop')
                .pipe(
                    filter(() => !this.disabled()),
                    takeUntil(this.dropAbort)
                )
                .subscribe((event) => {
                    this.ngZone.run(() => this.onDrop(event));
                });
        });
    }

    /** Stops all drag-and-drop event listeners and cleans up subscriptions. */
    stop(): void {
        this.dropAbort.next();
    }

    /**
     * Opens the dropzone overlay.
     *
     * @param config - Dropzone configuration
     */
    open(config?: KbqDropzoneData): void {
        if (this.overlayRef?.hasAttached()) return;

        this.overlayRef = this.createOverlay();

        let injector: Injector | null = null;

        if (config) {
            injector = Injector.create({
                parent: this.injector,
                providers: [{ provide: KBQ_DROPZONE_DATA, useValue: config }]
            });
        }

        this.overlayRef.attach(new ComponentPortal(KbqDropzoneContent, undefined, injector));

        setTimeout(() => this.overlayRef?.addPanelClass('kbq-dropzone-overlay__attached'));
    }

    /** Closes and disposes the overlay. */
    close(): void {
        this.overlayRef?.dispose();
    }

    /** @docs-private */
    override onDrop(event: DragEvent): void {
        super.onDrop(event);
        this.close();
    }

    /** @docs-private */
    protected createOverlay(): OverlayRef {
        return this.overlay.create({
            hasBackdrop: false,
            panelClass: [
                'kbq-dropzone-overlay',
                'kbq-fullscreen-dropzone',
                ...(this.animationsDisabled ? ['kbq-animations-disabled'] : [])
            ],
            width: '100%',
            height: '100%',
            positionStrategy: this.overlay.position().global().centerHorizontally().centerVertically()
        });
    }

    /**
     * Closes the overlay once the drag leaves the page. Safari reports a drag event with no `relatedTarget`
     * ([WebKit bug 66547](https://bugs.webkit.org/show_bug.cgi?id=66547)), so there the pointer position decides.
     */
    private onDragLeave(event: DragEvent): void {
        if (!isHtmlElementOrNull(event.currentTarget) || !isHtmlElementOrNull(event.relatedTarget)) return;

        const isWithinViewport = this.isSafari
            ? !isOutsideViewport({
                  event,
                  innerWidth: this.window.innerWidth,
                  innerHeight: this.window.innerHeight,
                  xAxisMinThreshold: 0,
                  yAxisMinThreshold: 0
              })
            : event.currentTarget?.contains(event.relatedTarget);

        if (isWithinViewport) return;

        event.preventDefault();
        event.stopPropagation();
        this.close();
    }
}

/**
 * Directive that turns an element into a local drag-and-drop zone.
 *
 * Displays an overlay over the host element on drag enter, handles drag events,
 * and emits dropped files to a connected file upload component.
 */
@Directive({
    selector: '[kbqLocalDropzone]',
    host: { class: 'kbq-local-dropzone__trigger' },
    exportAs: 'kbqLocalDropzone'
})
export class KbqLocalDropzone extends KbqDrop {
    private readonly elementRef = kbqInjectNativeElement();
    private readonly overlay: Overlay = inject(Overlay);
    private readonly viewContainerRef: ViewContainerRef = inject(ViewContainerRef);
    private readonly injector = inject(Injector);
    private readonly ngZone = inject(NgZone);
    private readonly destroyRef = inject(DestroyRef);

    /** File upload component to connect dropped files to */
    readonly connectedTo = input<KbqSingleFileUploadComponent | KbqMultipleFileUploadComponent>(undefined, {
        alias: 'kbqConnectedTo'
    });

    private readonly animationsDisabled = kbqAnimationsDisabled();
    private overlayRef?: OverlayRef;

    constructor() {
        super();

        this.filesDropped.subscribe((files) => this.connectedTo()?.onFileDropped(files));

        fromEvent<DragEvent>(this.elementRef, 'dragenter')
            .pipe(takeUntilDestroyed())
            .subscribe((event) => {
                event.preventDefault();
                event.stopPropagation();
                this.open();
            });

        this.destroyRef.onDestroy(() => this.close());
    }

    /** Opens the dropzone overlay positioned over the host element. */
    open(config?: KbqDropzoneData): void {
        if (this.overlayRef?.hasAttached()) return;

        this.overlayRef = this.createOverlay();

        let injector: Injector | null = null;

        if (config) {
            injector = Injector.create({
                parent: this.injector,
                providers: [{ provide: KBQ_DROPZONE_DATA, useValue: config }]
            });
        }

        this.overlayRef.attach(new ComponentPortal(KbqDropzoneContent, this.viewContainerRef, injector));

        this.init();

        setTimeout(() => this.overlayRef?.addPanelClass('kbq-dropzone-overlay__attached'));
    }

    /** Closes and disposes the overlay. */
    close(): void {
        this.overlayRef?.dispose();
    }

    /** @docs-private */
    override onDrop(event: DragEvent) {
        super.onDrop(event);
        this.close();
    }

    /**
     * Initializes drag-and-drop event listeners on the overlay element.
     * Handles dragover, dragleave, and drop events to manage overlay state and file drops.
     */
    protected init(): void {
        this.ngZone.runOutsideAngular(() => {
            const overlayRef = this.overlayRef;

            if (!overlayRef) return;

            // Scoped to the overlay rather than to the directive: `open()` runs on every drag-in, so
            // a directive-scoped stream would strand three more subscriptions on a disposed element
            // per drag-in/drag-out cycle.
            const detached = overlayRef.detachments();

            fromEvent<DragEvent>(overlayRef.overlayElement, 'dragover')
                .pipe(
                    filter(() => !this.disabled()),
                    takeUntil(detached)
                )
                .subscribe((event) => {
                    event.preventDefault();
                    event.stopPropagation();
                });

            fromEvent<DragEvent>(overlayRef.overlayElement, 'dragleave')
                .pipe(
                    filter(() => !this.disabled()),
                    takeUntil(detached)
                )
                .subscribe((event) => this.onDragLeave(event));

            fromEvent<DragEvent>(overlayRef.overlayElement, 'drop')
                .pipe(
                    filter(() => !this.disabled()),
                    takeUntil(detached)
                )
                .subscribe((event) => this.onDrop(event));
        });
    }

    /** Creates an overlay positioned and sized to match the host element. */
    protected createOverlay(): OverlayRef {
        return this.overlay.create({
            hasBackdrop: false,
            panelClass: [
                'kbq-dropzone-overlay',
                'kbq-local-dropzone',
                ...(this.animationsDisabled ? ['kbq-animations-disabled'] : [])
            ],
            width: this.elementRef.offsetWidth,
            height: this.elementRef.offsetHeight,
            positionStrategy: this.overlay
                .position()
                .flexibleConnectedTo(this.elementRef)
                .withFlexibleDimensions(false)
                .withPositions([
                    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'top' }
                ])
        });
    }

    private onDragLeave(event: DragEvent): void {
        if (!isHtmlElementOrNull(event.currentTarget) || !isHtmlElementOrNull(event.relatedTarget)) return;

        const rects = this.elementRef.getBoundingClientRect();
        const isWithinViewport = this.isSafari
            ? !isOutsideViewport({
                  event,
                  innerWidth: rects.x + this.elementRef.offsetWidth,
                  innerHeight: rects.y + this.elementRef.offsetHeight,
                  xAxisMinThreshold: rects.x,
                  yAxisMinThreshold: rects.y
              })
            : event.currentTarget?.contains(event.relatedTarget);

        if (isWithinViewport) return;

        event.preventDefault();
        event.stopPropagation();
        this.close();
    }
}

/** Component that displays an empty state for file upload areas. */
@Component({
    selector: 'kbq-file-upload-empty-state',
    imports: [
        KbqEmptyStateIcon,
        KbqEmptyStateTitle,
        KbqEmptyStateText,
        KbqIcon,
        NgTemplateOutlet
    ],
    template: `
        <i
            class="kbq-multiple-file-upload__empty-state-upload-icon"
            kbq-empty-state-icon
            kbq-icon="kbq-cloud-arrow-up-o_24"
        ></i>
        @if (title()) {
            <div kbq-empty-state-title>{{ title() }}</div>
        }
        @if (caption(); as captionText) {
            <div kbq-empty-state-text>
                @if (isTemplateRef(captionText)) {
                    <ng-container [ngTemplateOutlet]="captionText" />
                } @else if (captionText) {
                    {{ captionText }}
                }
            </div>
        }
    `,
    styleUrls: ['./dropzone.scss', '../empty-state/empty-state.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-multiple-file-upload__empty-state'
    }
})
export class KbqFileUploadEmptyState extends KbqEmptyState {
    /** Title text to display below the upload icon */
    readonly title = input<string>();

    /** Caption text or template to display below the title */
    readonly caption = input<string | TemplateRef<unknown>>();

    /**
     * Same input as `KbqEmptyState.size`, redeclared only to default to `big` instead of `normal`.
     * It used to be a `super()`-time assignment, which an `input()` cannot take.
     */
    override readonly size = input<KbqDefaultSizes>('big');

    /** @docs-private */
    protected isTemplateRef(value: string | TemplateRef<unknown>): value is TemplateRef<unknown> {
        return value instanceof TemplateRef;
    }
}

@Component({
    selector: 'kbq-dropzone-content',
    imports: [KbqFileUploadEmptyState],
    template: `
        <kbq-file-upload-empty-state
            [size]="config?.size ?? 'normal'"
            [title]="config?.title ?? title()"
            [caption]="config?.caption ?? ''"
        />
    `,
    styleUrl: './dropzone.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-dropzone-content',
        '[attr.tabindex]': '0',
        '[attr.data-testid]': 'testId()'
    },
    // The carrier exposes no input: the content is created through the overlay, so there is no element for
    // a consumer to bind on, and it backs the `read()` call below. It re-merges the ancestor carriers only
    // when `KbqLocalDropzone` creates it, through that directive's own `ViewContainerRef`; the full-screen
    // service is provided in root and attaches without one, so there the carrier resolves no ancestor.
    hostDirectives: [CdkTrapFocus, KbqLocaleOverridesDirective]
})
export class KbqDropzoneContent {
    /** @docs-private */
    protected readonly config = inject<KbqDropzoneData>(KBQ_DROPZONE_DATA, { optional: true });
    private readonly trapFocus = inject(CdkTrapFocus, { host: true });
    private readonly testIdPrefix = inject(KBQ_TEST_ID_PREFIX);
    private readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'fileUpload',
        KBQ_FILE_UPLOAD_LOCALE_CONFIGURATION
    );

    /** @docs-private */
    protected readonly testId = computed(() => kbqResolveTestId(this.testIdPrefix(), 'file-upload-overlay-content'));

    /** @docs-private */
    protected readonly title = computed(() => this.localeConfiguration().multiple.title);

    constructor() {
        this.trapFocus.autoCapture = this.config?.autoCapture ?? true;
    }
}
