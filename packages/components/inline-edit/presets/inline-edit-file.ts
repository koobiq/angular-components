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
import { KbqDataSizePipe, KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqEllipsisCenterDirective } from '@koobiq/components/ellipsis-center';
import type { KbqFileItem } from '@koobiq/components/file-upload';
import { KbqSingleFileUploadComponent } from '@koobiq/components/file-upload';
import {
    KbqInlineEdit,
    KbqInlineEditPlaceholder,
    type KbqInlineEditValue,
    type KbqInlineEditViewContext
} from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Placeholder, empty label, and size visibility for the file view template. */
class KbqInlineEditFileViewState {
    readonly placeholder = signal('');
    readonly empty = signal('');
    readonly showFileSize = signal(true);
}

const fileOf = (value: unknown): File | null => {
    if (value == null) return null;

    if (value instanceof File) return value;

    if (typeof value === 'object' && 'file' in value && value.file instanceof File) {
        return value.file;
    }

    return null;
};

const sameFile = (left: KbqInlineEditValue, right: KbqInlineEditValue): boolean => {
    const leftFile = fileOf(left);
    const rightFile = fileOf(right);

    if (leftFile === null && rightFile === null) return true;
    if (leftFile === null || rightFile === null) return false;

    return (
        leftFile.name === rightFile.name &&
        leftFile.size === rightFile.size &&
        leftFile.lastModified === rightFile.lastModified
    );
};

/** Default View Mode of `kbqInlineEditFile`. Not a preset: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-file-view',
    imports: [KbqDataSizePipe, KbqEllipsisCenterDirective, KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            @if (name(value); as fileName) {
                <div class="kbq-file-item kbq-inline-edit-file__item">
                    <div class="kbq-file-item__text-wrapper">
                        <div class="kbq-file-item__text" [kbqEllipsisCenter]="fileName" [minVisibleLength]="10"></div>
                    </div>
                    @if (state.showFileSize()) {
                        <div class="kbq-file-item__size">
                            {{ size(value) | kbqDataSize }}
                        </div>
                    }
                </div>
            } @else {
                <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
            }
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditFileView {
    readonly state = inject(KbqInlineEditFileViewState);

    readonly view = viewChild.required<TemplateRef<unknown>>('view');

    protected name(value: unknown): string | null {
        const file = fileOf(value);

        return file?.name ?? null;
    }

    protected size(value: unknown): number {
        return fileOf(value)?.size ?? 0;
    }
}

/**
 * Default View Mode for a `kbq-single-file-upload` inside `kbq-inline-edit`.
 * The upload keeps `formControl` / `formControlName` and projected caption content.
 * This directive only registers the view.
 */
@Directive({
    selector: 'kbq-single-file-upload[kbqInlineEditFile]'
})
export class KbqInlineEditFile implements OnInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly fileUpload = inject(KbqSingleFileUploadComponent, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { host: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );

    private readonly state = new KbqInlineEditFileViewState();
    private viewRef: ComponentRef<KbqInlineEditFileView> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditFileView, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditFileViewState, useValue: this.state }],
                parent: this.injector
            })
        });
        this.destroyRef.onDestroy(() => this.viewRef?.destroy());

        effect(() => {
            this.state.empty.set(this.locale().empty);
            this.state.showFileSize.set(this.fileUpload.showFileSize());
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control || !this.viewRef) return;

        const current = signal<File | KbqFileItem | null>(control.value ?? null);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value ?? null));
        this.viewRef.changeDetectorRef.detectChanges();

        const release = this.inlineEdit.registerPreset(
            this.viewRef.instance.view() as TemplateRef<KbqInlineEditViewContext>,
            () => (current() ?? null) as KbqInlineEditValue,
            (value) => control.setValue(value == null ? null : (value as File | KbqFileItem)),
            { compare: sameFile }
        );

        this.destroyRef.onDestroy(release);
    }
}
