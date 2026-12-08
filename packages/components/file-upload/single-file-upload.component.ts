import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import { isPlatformBrowser } from '@angular/common';
import {
    afterNextRender,
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    contentChildren,
    type DoCheck,
    effect,
    type ElementRef,
    inject,
    Injector,
    input,
    type OnChanges,
    output,
    PLATFORM_ID,
    type SimpleChanges,
    untracked,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { ControlValueAccessor, FormControlStatus } from '@angular/forms';
import { BehaviorSubject, distinctUntilChanged } from 'rxjs';
import {
    type ErrorStateMatcher,
    KbqDataSizePipe,
    type KbqFileUploadLocaleConfiguration,
    KbqLocaleOverridesDirective,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqEllipsisCenterDirective } from '@koobiq/components/ellipsis-center';
import { KBQ_FORM_FIELD_DEFAULT_OPTIONS, KbqError, KbqHint, KbqLabel } from '@koobiq/components/form-field';
import { KbqIcon, KbqIconButton } from '@koobiq/components/icon';
import { KbqProgressSpinner, type ProgressSpinnerMode } from '@koobiq/components/progress-spinner';
import { type KbqDropzoneData, KbqFullScreenDropzoneService } from './dropzone';
import {
    type KbqFile,
    type KbqFileItem,
    KbqFileUploadAllowedType,
    type KbqFileUploadAllowedTypeValues,
    KbqFileUploadBase,
    type KbqFileUploadCaptionContext,
    kbqFileUploadCaptionContext,
    kbqFileUploadHintParentProvider
} from './file-upload';
import { KbqFileUploadCaption } from './file-upload-caption';
import { KbqFileDropDirective, KbqFileList, type KbqFileLoader, KbqFileUploadContext } from './primitives';

let nextSingleFileUploadUniqueId = 0;

export const KBQ_SINGLE_FILE_UPLOAD_DEFAULT_CONFIGURATION: KbqFileUploadLocaleConfiguration['single'] =
    ruRULocaleData.fileUpload.single;

@Component({
    selector: 'kbq-single-file-upload,kbq-file-upload:not([multiple])',
    imports: [
        KbqFileDropDirective,
        KbqIcon,
        KbqIconButton,
        KbqProgressSpinner,
        KbqEllipsisCenterDirective,
        KbqDataSizePipe,
        KbqFileUploadCaption
    ],
    templateUrl: './single-file-upload.component.html',
    styleUrls: ['./file-upload.scss', './file-upload-tokens.scss', './single-file-upload.component.scss'],
    providers: [KbqFullScreenDropzoneService, kbqFileUploadHintParentProvider],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-single-file-upload',
        '[class.kbq-single-file-upload_selected]': '!!file',
        '(focusout)': 'onFocusOut($event)'
    },
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] },
        {
            // `multiple` is deliberately not passed through: this component holds one file, and
            // forwarding it put the hidden input back into multi-select, so the system dialog offered
            // a selection the component then threw away.
            directive: KbqFileUploadContext,
            inputs: ['id', 'disabled']
        },
        { directive: KbqFileList }
    ]
})
export class KbqSingleFileUploadComponent
    extends KbqFileUploadBase
    implements OnChanges, AfterViewInit, ControlValueAccessor, DoCheck
{
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly injector = inject(Injector);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly formFieldDefaults = inject(KBQ_FORM_FIELD_DEFAULT_OPTIONS, { optional: true });

    /**
     * A value responsible for progress spinner type.
     * Loading logic depends on selected mode
     */
    readonly progressMode = input<ProgressSpinnerMode>('determinate');

    /** Array of file type specifiers */
    readonly accept = input<string[]>();
    readonly inputId = input<string>(`kbq-single-file-upload-${nextSingleFileUploadUniqueId++}`);

    /**
     * Controls whether to display the file size information. Defaults to `true`.
     */
    readonly showFileSize = input<boolean, unknown>(true, { transform: booleanAttribute });

    /**
     * Determines which kind of items the upload component can accept. Defaults to `'file'`.
     */
    readonly allowed = input<KbqFileUploadAllowedTypeValues>(KbqFileUploadAllowedType.File);

    /**
     * Controls whether to display fullscreen dropzone.
     * Provide configuration object to enable, or undefined to disable.
     */
    readonly fullScreenDropZone = input<KbqDropzoneData | boolean>();

    /** @docs-private */
    readonly errorStateMatcherInput = input<ErrorStateMatcher | undefined>(undefined, { alias: 'errorStateMatcher' });

    /**
     * Whether the upload is required. Sets `aria-required` on the file input.
     * Same attribute as on native inputs and `kbqInput`.
     */
    readonly required = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /**
     * Whether the label of a required upload ends with the `*` marker.
     * Same switch as on `kbq-form-field`, including `KBQ_FORM_FIELD_DEFAULT_OPTIONS`. Defaults to `false`.
     */
    override readonly showRequiredMarker = input<boolean, boolean | string | null | undefined>(
        !!this.formFieldDefaults?.showRequiredMarker,
        { transform: booleanAttribute }
    );

    /** @docs-private */
    readonly fileInput = input<KbqFileItem | null | undefined>(undefined, { alias: 'file' });

    /** Emits an event containing an updated file. */
    readonly fileChange = output<KbqFileItem | null>();

    /**
     * Emits the files a selection or a drop discarded: everything past the first one, since the
     * component holds a single file. `accept` is not part of this — it only filters the OS dialog.
     */
    readonly rejected = output<File[]>();

    private readonly caption = viewChild(KbqFileUploadCaption);

    /** @docs-private */
    protected readonly hint = contentChildren(KbqHint);

    /** @docs-private */
    protected readonly error = contentChildren(KbqError);

    /** @docs-private */
    protected readonly label = contentChild(KbqLabel);

    /** @docs-private */
    protected readonly fileLoader = computed<KbqFileLoader | undefined>(() => this.caption()?.fileLoader());

    /**
     * Ids of the projected field error and hints for the file input.
     *
     * Reads `describedByInvalid` rather than `errorState`: that field is written in `ngDoCheck`,
     * and a computed would keep the previous ids.
     *
     * @docs-private
     */
    protected readonly describedBy = computed(() => {
        const ids = [
            ...(this.describedByInvalid() ? this.error().map((item) => item.id()) : []),
            ...this.hint().map((item) => item.id())
        ];

        return ids.join(' ') || null;
    });

    /** An object used to control the error state of the component. Defaults to the injected `ErrorStateMatcher`. */
    errorStateMatcher: ErrorStateMatcher = this.defaultErrorStateMatcher;

    /** @docs-private */
    protected readonly captionContext = computed<KbqFileUploadCaptionContext>(() => {
        const config = this.localeConfiguration().single;

        return kbqFileUploadCaptionContext(config, this.allowed(), config.captionTextWithFolder);
    });

    /**
     * The selected file, or `null`.
     *
     * Writing it is the model→view direction, same as `writeValue()`: it fills the list and tells
     * nobody. `cvaOnChange` and `(fileChange)` belong to the paths a user drives — see `addFile()`
     * and `deleteItem()` — so a `[file]` binding cannot make the form look edited.
     */
    // An accessor, not a `model()`: the store is `KbqFileList.list`, a model on the host directive that the template
    // reads and that `remove()`, `removeAt()` and `replace()` mutate. A `model()` here would be a second store to keep
    // in sync with that one.
    get file(): KbqFileItem | null {
        const files = this.fileList.list();

        return files[0] ?? null;
    }

    set file(currentFile: KbqFileItem | null) {
        this.setFileList(currentFile === null ? [] : [currentFile]);
    }

    /** @docs-private */
    get input(): ElementRef<HTMLInputElement> | undefined {
        return this.fileLoader()?.input();
    }

    /** @docs-private */
    get acceptedFiles(): string {
        return this.accept()?.join(',') || '*/*';
    }

    /** @docs-private */
    get hasHint(): boolean {
        return this.hint().length > 0 || (this.errorState && this.error().length > 0);
    }

    /**
     * Indicates an invalid state based on file errors or `errorState`,
     * applying a CSS class in HTML for visual feedback.
     *
     * @docs-private
     */
    get invalid(): boolean {
        return !!this.file?.hasError || this.errorState;
    }

    constructor() {
        super();

        if (this.ngControl) {
            // Note: we provide the value accessor through here, instead of
            // the `providers` to avoid running into a circular import.
            this.ngControl.valueAccessor = this;
        }

        // Opened once, next to the effect rather than inside it: an effect re-run must not add a
        // second listener to the same stream, or one physical drop adds the file twice.
        this.dropzoneService.filesDropped.subscribe((files) => this.onFileDropped(files));

        effect(() => {
            const fullScreenDropZone = this.fullScreenDropZone();

            if (fullScreenDropZone) {
                const config = fullScreenDropZone === true ? ({} satisfies KbqDropzoneData) : fullScreenDropZone;

                this.dropzoneService.init(config);
            } else {
                this.dropzoneService.stop();
            }
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        // A bound `undefined` falls back to the default matcher and clears the file.
        if (changes['errorStateMatcherInput']) {
            this.errorStateMatcher = this.errorStateMatcherInput() ?? this.defaultErrorStateMatcher;
        }

        if (changes['fileInput']) this.file = this.fileInput() ?? null;
    }

    ngDoCheck() {
        if (this.ngControl) {
            // We need to re-evaluate this on every change detection cycle, because there are some
            // error triggers that we can't subscribe to (e.g. parent form submissions). This means
            // that whatever logic is in here has to be super lean or we risk destroying the performance.
            this.updateErrorState();
        }

        this.syncRequiredFromHost(this.required());
        this.syncFieldState(this.errorState);
    }

    ngAfterViewInit() {
        // FormControl specific errors update — set hasError on current KbqFileItem when control is invalid
        this.ngControl?.statusChanges
            ?.pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
            .subscribe((status: FormControlStatus) => {
                const file = this.file;

                if (file) {
                    file.hasError = status === 'INVALID';
                }

                this.cdr.markForCheck();
            });

        this.stateChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.cdr.markForCheck());
    }

    /** Id of the file input the projected label points at. @docs-private */
    protected fileInputId(): string {
        const hostId = this.fileUploadContext.id();

        return hostId ? `${hostId}-file` : this.inputId();
    }

    /** Id of the projected label, or `null` when there is none. @docs-private */
    protected labelId(): string | null {
        return this.label() ? `${this.fileInputId()}-label` : null;
    }

    /**
     * cvaOnChange function registered via registerOnChange (ControlValueAccessor).
     *
     * @docs-private
     */
    cvaOnChange = (_: KbqFileItem | null) => {};

    /**
     * onTouch function registered via registerOnTouch (ControlValueAccessor).
     *
     * @docs-private
     */
    onTouched = () => {};

    /**
     * Implemented as part of ControlValueAccessor.
     *
     * @docs-private
     */
    writeValue(file: File | KbqFileItem | null): void {
        // Writes the list directly instead of going through the `file` setter: that setter is the
        // view→model half of the CVA, so routing Angular's model→view callback through it would mark
        // the control dirty and re-emit `valueChanges` on every programmatic value — including the
        // `setValue` that `reset()` runs after `markAsPristine()`. `(fileChange)` is not emitted here
        // either: it reports a user action, not a value the form pushed in.
        // @TODO: remove File from arguments since it redundant. It resolves SSR (#DS-4414)
        if (!isPlatformBrowser(this.platformId)) {
            // Only a plain item can be mapped without the browser `File` API, and that is enough for a
            // pre-populated form to render (#DS-4414).
            this.setFileList(file && 'file' in file ? [file] : []);

            return;
        }

        this.setFileList(file ? [file instanceof File ? this.mapToFileItem(file) : file] : []);
    }

    /**
     * Implemented as part of ControlValueAccessor.
     *
     * @docs-private
     */
    registerOnChange(fn: any): void {
        this.cvaOnChange = fn;
    }

    /**
     * Implemented as part of ControlValueAccessor.
     *
     * @docs-private
     */
    registerOnTouched(fn: any): void {
        this.onTouched = fn;
    }

    /**
     * Sets the disabled state of the control. Implemented as a part of ControlValueAccessor.
     *
     * @param isDisabled Whether the control should be disabled.
     *
     * @docs-private
     */
    setDisabledState(isDisabled: boolean): void {
        this.fileUploadContext.disabled.set(isDisabled);
        this.cdr.markForCheck();
    }

    /** @docs-private */
    onFileSelectedViaClick({ target }: Event): void {
        if (this.disabled) return;

        const selected = target instanceof HTMLInputElement ? Array.from(target.files ?? []) : [];

        if (selected.length) {
            this.addFile(selected);
        }

        this.onTouched();
        // allows the same file selection every time user clicks on the control.
        this.renderer.setProperty(target, 'value', null);
    }

    /** @docs-private */
    onFileDropped(files: KbqFile[]): void {
        if (this.disabled) return;

        if (files?.length) {
            this.addFile(files);
        }

        // mark as touched after file drop even if file wasn't correct
        this.onTouched();
    }

    /** @docs-private */
    deleteItem(event?: Event, origin?: FocusOrigin): void {
        // Untracked: called from a consumer's `effect()`, the state read on the way — the file, `disabled` — would make
        // the effect run again whenever a file is added, and remove it.
        untracked(() => this.removeFile(event, origin));
    }

    /** Body of `deleteItem()`. */
    private removeFile(event?: Event, origin?: FocusOrigin): void {
        if (this.disabled) return;

        event?.stopPropagation();

        const removed = this.file;

        this.file = null;
        this.cvaOnChange(null);
        this.fileChange.emit(this.file);
        // mark as touched after file drop even if file wasn't correct
        this.onTouched();

        if (removed) {
            this.announce(this.withFileName(this.localeConfiguration().a11y.fileRemoved, removed.file.name));
        }

        // The input to focus is rendered in place of the file.
        afterNextRender(
            () => {
                const input = this.input?.nativeElement;

                if (input) {
                    this.focusMonitor.focusVia(input, origin ?? 'keyboard');
                }
            },
            { injector: this.injector }
        );
    }

    /**
     * Marks the control touched once focus leaves the whole uploader, so the default
     * `ErrorStateMatcher` shows a `required` error to a user who tabbed through without attaching
     * anything. Moving between the browse link and the remove control stays inside and does not count.
     *
     * @docs-private
     */
    protected onFocusOut({ relatedTarget }: FocusEvent): void {
        if (this.elementRef.nativeElement.contains(relatedTarget as Node | null)) return;

        this.onTouched();
        this.stateChanges.next();
    }

    /** Keeps the first file — the component holds one — and reports the rest as rejected. */
    private addFile(files: File[]): void {
        const [file, ...discarded] = files;

        if (!file) return;

        this.file = this.mapToFileItem(file);
        this.cvaOnChange(this.file);
        this.fileChange.emit(this.file);

        const config = this.localeConfiguration().a11y;

        if (discarded.length) {
            this.rejected.emit(discarded);
        }

        this.announce(this.withFileName(config.fileAdded, file.name), discarded.length ? config.filesNotAdded : '');
    }

    private mapToFileItem(file: File): KbqFileItem {
        return {
            file,
            progress: new BehaviorSubject<number>(0),
            loading: new BehaviorSubject<boolean>(false)
        };
    }
}
