import {
    ChangeDetectionStrategy,
    Component,
    Directive,
    effect,
    inject,
    type OnInit,
    signal,
    type TemplateRef,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { KbqDataSizePipe } from '@koobiq/components/core';
import { KbqEllipsisCenterDirective } from '@koobiq/components/ellipsis-center';
import type { KbqFileItem } from '@koobiq/components/file-upload';
import { KbqSingleFileUploadComponent } from '@koobiq/components/file-upload';
import { KbqInlineEditPlaceholder, type KbqInlineEditValue } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

/** Placeholder, empty label, and size visibility for the file view template. */
class KbqInlineEditFileViewState extends KbqInlineEditViewState {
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
    providers: [{ provide: KbqInlineEditViewStateToken, useClass: KbqInlineEditFileViewState }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditFileView {
    readonly state = inject(KbqInlineEditViewStateToken) as KbqInlineEditFileViewState;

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
    selector: 'kbq-single-file-upload[kbqInlineEditFile]',
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditFileView }]
})
export class KbqInlineEditFile extends KbqInlineEditPresetDirective implements OnInit {
    private readonly fileUpload = inject(KbqSingleFileUploadComponent, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });

    constructor() {
        super();

        effect(() => {
            (this.state as KbqInlineEditFileViewState).showFileSize.set(this.fileUpload.showFileSize());
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control) return;

        const current = signal<File | KbqFileItem | null>(control.value ?? null);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value ?? null));

        this.registerView({
            read: () => (current() ?? null) as KbqInlineEditValue,
            write: (value) => control.setValue(value == null ? null : (value as File | KbqFileItem)),
            compare: sameFile
        });
    }
}
