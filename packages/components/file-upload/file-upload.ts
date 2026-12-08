import {
    ChangeDetectorRef,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    inject,
    Renderer2,
    type Signal,
    signal,
    type WritableSignal
} from '@angular/core';
import { FormGroupDirective, NgControl, NgForm, type UntypedFormControl, Validators } from '@angular/forms';
import { type BehaviorSubject, combineLatest, of, Subject, type Subscription } from 'rxjs';
import {
    ErrorStateMatcher,
    type KbqEnumValues,
    type KbqFileUploadLocaleConfiguration,
    kbqInjectA11yLocaleConfiguration,
    KbqLocaleOverridesDirective
} from '@koobiq/components/core';
import { kbqHintParentFactoryProvider } from '@koobiq/components/form-field';
import { KbqFullScreenDropzoneService } from './dropzone';
import { KBQ_FILE_UPLOAD_LOCALE_CONFIGURATION } from './file-upload.tokens';
import { KbqFileList, KbqFileUploadContext } from './primitives';

/**
 * Makes the hints of a file upload compact and has them follow its disabled state.
 *
 * @internal
 */
export const kbqFileUploadHintParentProvider = kbqHintParentFactoryProvider(() => {
    const context = inject(KbqFileUploadContext);

    return { compact: signal(true), disabled: computed(() => !!context.disabled()) };
});

export interface KbqFile extends File {
    /* used when directory dropped */
    fullPath: string;
}

export interface KbqFileItem {
    file: File;
    hasError?: boolean;
    loading?: BehaviorSubject<boolean>;
    progress?: BehaviorSubject<number>;
}

/** What the `loading` and `progress` subjects of a file item last emitted. */
type KbqFileItemStatus = { loading: boolean; progress: number };

/** The subscription to the subjects of a listed item, kept while the item stays listed. */
type KbqFileItemTracker = Pick<KbqFileItem, 'loading' | 'progress'> & {
    status: WritableSignal<KbqFileItemStatus>;
    subscription: Subscription;
};

/** Upload modes enum. */
export enum KbqFileUploadAllowedType {
    File = 'file',
    Folder = 'folder',
    Mixed = 'mixed'
}

/** Allowed upload modes for the upload component. */
export type KbqFileUploadAllowedTypeValues = KbqEnumValues<KbqFileUploadAllowedType>;

/** Strategy for merging newly selected/dropped files into the existing file list. */
export enum KbqFileUploadAddStrategy {
    /** Accumulates files across interactions, skipping files that duplicate ones already present. */
    Concat = 'concat',
    /** Discards the previous selection, mirroring native `<input multiple>` behavior. */
    Replace = 'replace'
}

/** Allowed add strategies for the upload component. */
export type KbqFileUploadAddStrategyValues = KbqEnumValues<KbqFileUploadAddStrategy>;

/** @docs-private */
export type KbqFileUploadCaptionContext = {
    captionText: string;
    browseLink?: string;
    captionTextSeparator?: string;
    browseLinkFolder?: string;
};

/**
 * Builds the caption of a dropzone from a locale config.
 *
 * `fileCaption` is the File-mode string to split on `{{ browseLink }}`; Mixed and Folder ignore it.
 *
 * @internal
 */
export function kbqFileUploadCaptionContext(
    config: KbqFileUploadLocaleConfiguration['single'],
    allowed: KbqFileUploadAllowedTypeValues,
    fileCaption: string
): KbqFileUploadCaptionContext {
    switch (allowed) {
        case KbqFileUploadAllowedType.Mixed: {
            const [before = '', after = ''] = config.captionTextWithFolder.split('{{ browseLink }}');
            const [captionTextSeparator] = after.split('{{ browseLinkFolderMixed }}');

            return {
                captionText: before,
                browseLink: config.browseLink,
                captionTextSeparator,
                browseLinkFolder: config.browseLinkFolderMixed
            };
        }
        case KbqFileUploadAllowedType.Folder: {
            const [before = ''] = config.captionTextOnlyFolder.split('{{ browseLinkFolder }}');

            return { captionText: before, browseLinkFolder: config.browseLinkFolder };
        }
        case KbqFileUploadAllowedType.File:
        default: {
            const [before = ''] = fileCaption.split('{{ browseLink }}');

            return { captionText: before, browseLink: config.browseLink };
        }
    }
}

/** @docs-private */
export abstract class KbqFileUploadBase {
    /** @docs-private */
    protected readonly fileUploadContext = inject(KbqFileUploadContext, { host: true });

    /** @docs-private */
    protected readonly fileList = inject<KbqFileList<KbqFileItem>>(KbqFileList, { host: true });

    /** @docs-private */
    protected readonly cdr = inject(ChangeDetectorRef);

    /** @docs-private */
    protected readonly renderer = inject(Renderer2);

    /** @docs-private */
    protected readonly destroyRef = inject(DestroyRef);

    /** Localized labels of both upload flavours, following the active locale. */
    readonly localeConfiguration: Signal<KbqFileUploadLocaleConfiguration> = inject(KbqLocaleOverridesDirective, {
        self: true
    }).read('fileUpload', KBQ_FILE_UPLOAD_LOCALE_CONFIGURATION);

    /** Accessible names of the icon-only controls the component renders itself. @docs-private */
    protected readonly a11yNames = kbqInjectA11yLocaleConfiguration();

    /** @docs-private */
    protected readonly ngControl = inject(NgControl, { optional: true, self: true });

    /** @docs-private */
    protected readonly parentForm = inject(NgForm, { optional: true });

    /** @docs-private */
    protected readonly parentFormGroup = inject(FormGroupDirective, { optional: true });

    /** @docs-private */
    protected readonly defaultErrorStateMatcher = inject(ErrorStateMatcher);

    /** @docs-private */
    protected readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    /** @docs-private */
    protected readonly dropzoneService = inject(KbqFullScreenDropzoneService);

    /** Replaced once per list change; an emission sets only the status signal of its item. */
    private readonly itemStatuses = signal<ReadonlyMap<KbqFileItem, KbqFileItemTracker>>(new Map());

    /**
     * Whether `Validators.required` is set on the bound control. Re-read in `ngDoCheck`: validators
     * notify nothing a signal could follow.
     */
    private readonly requiredByValidator = signal(false);
    private readonly requiredByAttribute = signal(false);

    /** Whether the upload is required by attribute or by `Validators.required`. @docs-private */
    protected readonly isRequired: Signal<boolean> = computed(
        () => this.requiredByAttribute() || this.requiredByValidator()
    );

    /**
     * Whether the label of a required upload ends with the `*` marker.
     * Same switch as on `kbq-form-field`, including `KBQ_FORM_FIELD_DEFAULT_OPTIONS`. Defaults to `false`.
     */
    readonly showRequiredMarker: Signal<boolean> = signal(false);

    /**
     * Tracks whether the component is in an error state based on the control, parent form,
     * and `errorStateMatcher`, triggering visual updates and state changes if needed.
     */
    errorState: boolean = false;

    /** An object used to control the error state of the component. */
    abstract errorStateMatcher: ErrorStateMatcher;

    /**
     * Whether the projected `kbq-error` is showing. `errorState` stays a field — it is the published
     * state — and a computed cannot read it, so `ngDoCheck` copies the visible invalid state here.
     */
    protected readonly describedByInvalid = signal(false);

    /**
     * Emits whenever the component state changes and should cause the parent
     * form-field to update. Implemented as part of `KbqFormFieldControl`.
     *
     * @docs-private
     */
    readonly stateChanges = new Subject<void>();

    /** Text of the live region that announces changes of the file list. @docs-private */
    protected readonly announcement = signal('');

    /** Whether the label ends with the required marker. @docs-private */
    protected readonly hasRequiredMarker = computed(() => !!this.showRequiredMarker() && this.isRequired());

    /** @docs-private */
    get disabled(): boolean {
        return this.fileUploadContext.disabled() ?? false;
    }

    constructor() {
        const trackers = new Map<KbqFileItem, KbqFileItemTracker>();

        // The items belong to the application, which drives their subjects: the view renders what they emit.
        effect(() => {
            const items = new Set(this.fileList.list());

            for (const [item, tracker] of trackers) {
                // An item whose subjects were replaced is followed anew.
                if (!items.has(item) || tracker.loading !== item.loading || tracker.progress !== item.progress) {
                    tracker.subscription.unsubscribe();
                    trackers.delete(item);
                }
            }

            for (const item of items) {
                if (trackers.has(item)) continue;

                const status = signal<KbqFileItemStatus>({ loading: false, progress: 0 });
                const subscription = combineLatest([item.loading ?? of(false), item.progress ?? of(0)]).subscribe(
                    ([loading, progress]) => status.set({ loading, progress })
                );

                trackers.set(item, { loading: item.loading, progress: item.progress, status, subscription });
            }

            this.itemStatuses.set(new Map(trackers));
        });

        this.destroyRef.onDestroy(() => trackers.forEach(({ subscription }) => subscription.unsubscribe()));
    }

    /** Whether the item's `loading` subject last emitted `true`. @docs-private */
    protected isLoading(item: KbqFileItem): boolean {
        return !!this.itemStatuses().get(item)?.status().loading;
    }

    /** What the item's `progress` subject last emitted, `0` until it does. @docs-private */
    protected uploadProgress(item: KbqFileItem): number {
        return this.itemStatuses().get(item)?.status().progress || 0;
    }

    /** @docs-private */
    protected setFileList(items: KbqFileItem[]): void {
        this.fileList.list.set(items);
        this.cdr.markForCheck();
    }

    /**
     * Pushes one message into the live region. Cleared first: a live region speaks on a content
     * change, so removing two identically named files in a row would otherwise stay silent.
     *
     * @docs-private
     */
    protected announce(...messages: string[]): void {
        const message = messages.filter(Boolean).join('. ');

        this.announcement.set('');
        setTimeout(() => this.announcement.set(message));
    }

    /** @docs-private */
    protected withFileName(template: string, fileName: string): string {
        return template.replace('{{ fileName }}', fileName);
    }

    /**
     * Re-evaluates matcher state and mirrors `errorState` / `required` into signals the template can read.
     *
     * @docs-private
     */
    protected synchronizeFormFieldSignals(required: boolean): void {
        if (this.ngControl) {
            this.updateErrorState();
        }

        this.#mirrorFormFieldSignals(required, this.errorState);
    }

    #mirrorFormFieldSignals(required: boolean, errorState: boolean): void {
        this.requiredByAttribute.set(required);
        this.describedByInvalid.set(errorState);
        this.requiredByValidator.set(!!this.ngControl?.control?.hasValidator(Validators.required));
    }

    /** @docs-private */
    updateErrorState() {
        const oldState = this.errorState;
        const parent = this.parentFormGroup || this.parentForm;
        const matcher = this.errorStateMatcher || this.defaultErrorStateMatcher;
        const control = this.ngControl ? (this.ngControl.control as UntypedFormControl) : null;
        const newState = matcher.isErrorState(control, parent);

        if (newState !== oldState) {
            this.errorState = newState;
            this.stateChanges.next();
        }
    }
}
