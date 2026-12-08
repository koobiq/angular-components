import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
    type AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    contentChildren,
    type DoCheck,
    effect,
    ElementRef,
    inject,
    input,
    type OnChanges,
    output,
    PLATFORM_ID,
    type SimpleChanges,
    TemplateRef,
    untracked,
    viewChild,
    viewChildren,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { ControlValueAccessor } from '@angular/forms';
import { BehaviorSubject } from 'rxjs';
import {
    type ErrorStateMatcher,
    KbqDataSizePipe,
    KbqLocaleOverridesDirective,
    type KbqMultipleFileUploadLocaleConfiguration,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqEllipsisCenterDirective } from '@koobiq/components/ellipsis-center';
import { KBQ_FORM_FIELD_DEFAULT_OPTIONS, KbqError, KbqHint, KbqLabel } from '@koobiq/components/form-field';
import { KbqIcon, KbqIconButton } from '@koobiq/components/icon';
import { KbqListModule } from '@koobiq/components/list';
import { KbqProgressSpinnerModule, type ProgressSpinnerMode } from '@koobiq/components/progress-spinner';
import { KbqScrollbar } from '@koobiq/components/scrollbar';
import { type KbqDropzoneData, KbqFileUploadEmptyState, KbqFullScreenDropzoneService } from './dropzone';
import {
    type KbqFile,
    type KbqFileItem,
    KbqFileUploadAddStrategy,
    type KbqFileUploadAddStrategyValues,
    KbqFileUploadAllowedType,
    type KbqFileUploadAllowedTypeValues,
    KbqFileUploadBase,
    type KbqFileUploadCaptionContext,
    kbqFileUploadCaptionContext,
    kbqFileUploadHintParentProvider
} from './file-upload';
import { KbqFileUploadCaption } from './file-upload-caption';
import { KbqFileDropDirective, KbqFileList, type KbqFileLoader, KbqFileUploadContext } from './primitives';

let nextMultipleFileUploadUniqueId = 0;

export const KBQ_MULTIPLE_FILE_UPLOAD_DEFAULT_CONFIGURATION: KbqMultipleFileUploadLocaleConfiguration =
    ruRULocaleData.fileUpload.multiple;

@Component({
    selector: 'kbq-multiple-file-upload,kbq-file-upload[multiple]',
    imports: [
        NgTemplateOutlet,
        KbqFileDropDirective,
        KbqIconButton,
        KbqIcon,
        KbqListModule,
        KbqDataSizePipe,
        KbqProgressSpinnerModule,
        KbqScrollbar,
        KbqEllipsisCenterDirective,
        KbqFileUploadCaption,
        KbqFileUploadEmptyState
    ],
    templateUrl: './multiple-file-upload.component.html',
    styleUrls: ['./file-upload.scss', './file-upload-tokens.scss', './multiple-file-upload.component.scss'],
    providers: [KbqFullScreenDropzoneService, kbqFileUploadHintParentProvider],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-multiple-file-upload',
        '(focusout)': 'onFocusOut($event)'
    },
    hostDirectives: [
        { directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] },
        {
            directive: KbqFileUploadContext,
            inputs: ['id', 'disabled']
        },
        { directive: KbqFileList, outputs: ['itemsAdded', 'itemRemoved'] }
    ]
})
export class KbqMultipleFileUploadComponent
    extends KbqFileUploadBase
    implements OnChanges, AfterViewInit, ControlValueAccessor, DoCheck
{
    private readonly focusMonitor = inject(FocusMonitor);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly formFieldDefaults = inject(KBQ_FORM_FIELD_DEFAULT_OPTIONS, { optional: true });

    /**
     * A value responsible for progress spinner type.
     * Loading logic depends on selected mode
     */
    readonly progressMode = input<ProgressSpinnerMode>('determinate');

    /** Array of file type specifiers */
    readonly accept = input<string[]>();
    readonly size = input<'compact' | 'default'>('default');

    /**
     * custom ID for the file input element.
     */
    readonly inputId = input<string>(`kbq-multiple-file-upload-${nextMultipleFileUploadUniqueId++}`);

    /**
     * Determines which kind of items the upload component can accept. Defaults to `'file'`.
     */
    readonly allowed = input<KbqFileUploadAllowedTypeValues>(KbqFileUploadAllowedType.File);

    /**
     * Controls whether to display fullscreen dropzone.
     * Provide configuration object to enable, or undefined to disable.
     */
    readonly fullScreenDropZone = input<KbqDropzoneData | boolean>();

    /**
     * Controls how newly selected/dropped files are merged into the existing list.
     * `concat` accumulates files across interactions, skipping files that duplicate ones already present.
     * `replace` discards the previous selection, mirroring native input file multiple behavior. Defaults to `'concat'`.
     */
    readonly addStrategy = input<KbqFileUploadAddStrategyValues>(KbqFileUploadAddStrategy.Concat);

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
    readonly filesInput = input<KbqFileItem[] | undefined>(undefined, { alias: 'files' });

    /** Emits an event containing an updated file list. */
    readonly filesChange = output<KbqFileItem[]>();

    /**
     * Emits an event containing a chunk of files added to the file list.
     * Useful when handling added files, skipping filtering file list.
     */
    readonly filesAdded = output<KbqFileItem[]>();

    /**
     * Emits an event containing a tuple of file and file's index when removed from the file list.
     * Useful when handle removed files, skipping filtering file list.
     */
    readonly fileRemoved = output<[
            KbqFileItem,
            number
        ]>();

    /**
     * Emits the files a selection or a drop discarded — with the default `concat` strategy, the ones
     * that duplicate a file already in the list. `accept` is not part of this: it only filters the OS
     * dialog.
     */
    readonly rejected = output<File[]>();

    /** File Icon Template */
    protected readonly customFileIcon = contentChild('kbqFileIcon', { read: TemplateRef });
    private readonly caption = viewChild(KbqFileUploadCaption);

    /** The list's scroll viewport. Absent until there is at least one file to list. */
    private readonly listViewport = viewChild(KbqScrollbar);

    /** @docs-private */
    protected readonly hint = contentChildren(KbqHint);

    /** @docs-private */
    protected readonly error = contentChildren(KbqError);

    /** @docs-private */
    protected readonly label = contentChild(KbqLabel);

    /** Remove controls of the rendered rows, used to keep focus in the list after a deletion. */
    // `read` is load-bearing: `kbq-icon-button` is a component, so a bare `#fileAction` reference
    // would resolve to its instance rather than to the element.
    private readonly fileActions = viewChildren('fileAction', { read: ElementRef });

    /** File count the scrollbar was last revealed for — see the effect in the constructor. */
    private announcedFileCount = 0;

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
        const config = this.localeConfiguration().multiple;
        const fileCaption = this.size() === 'compact' ? config.captionTextForCompactSize : config.captionText;
        const context = kbqFileUploadCaptionContext(config, this.allowed(), fileCaption);

        if (this.fileList.list().length) {
            return { ...context, captionText: this.captionTextWhenSelected };
        }

        return context;
    });

    /**
     * The selected files.
     *
     * Writing it is the model→view direction, same as `writeValue()`: it fills the list and tells
     * nobody. `cvaOnChange` and `(filesChange)` belong to the paths a user drives — see
     * `onFileAdded()` and `deleteFile()` — so a `[files]` binding cannot make the form look edited.
     */
    // An accessor, not a `model()`: the store is `KbqFileList.list`, a model on the host directive that the template
    // iterates and that `addArray()`, `replace()` and `removeAt()` mutate. A `model()` here would be a second store to
    // keep in sync with that one.
    get files(): KbqFileItem[] {
        return this.fileList.list();
    }

    set files(currentFileList: KbqFileItem[]) {
        this.setFileList(currentFileList);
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
     * Indicates an invalid state based on `errorState`,
     * applying a CSS class in HTML for visual feedback.
     *
     * @docs-private
     */
    get invalid(): boolean {
        return this.errorState;
    }

    /** @docs-private */
    protected get captionTextWhenSelected(): string {
        return this.localeConfiguration().multiple.captionTextWhenSelected.split('{{ browseLink }}')[0] ?? '';
    }

    constructor() {
        super();

        if (this.ngControl) {
            // Note: we provide the value accessor through here, instead of
            // the `providers` to avoid running into a circular import.
            this.ngControl.valueAccessor = this;
        }

        this.dropzoneService.filesDropped.subscribe((files) => this.onFileDropped(files));

        // Briefly reveals the scrollbar whenever the list arrives or grows, so whether the list scrolls
        // is answered on sight rather than only once the pointer enters it. Both signals are read: the
        // viewport appears a tick after the first file does, and a later file can push a list that fitted
        // past its height cap.
        //
        // Gated on growth, not on any write: `list` is re-set wholesale by the `files` setter and by
        // `writeValue`, so an unguarded effect would re-announce scrollability while the user is deleting
        // rows, and would fire on every change-detection pass for a consumer binding `[files]` to an
        // expression that returns a fresh array.
        effect(() => {
            const count = this.fileList.list().length;
            const viewport = this.listViewport();

            if (!viewport) {
                // The list is gone; nothing has been announced for the next one that appears.
                this.announcedFileCount = 0;

                return;
            }

            if (count > this.announcedFileCount) {
                viewport.flashScrollIndicators();
            }

            this.announcedFileCount = count;
        });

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
        // A bound `undefined` falls back to the default matcher and clears the files.
        if (changes['errorStateMatcherInput']) {
            this.errorStateMatcher = this.errorStateMatcherInput() ?? this.defaultErrorStateMatcher;
        }

        if (changes['filesInput']) this.files = this.filesInput() ?? [];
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
    cvaOnChange = (_: KbqFileItem[]) => {};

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
    writeValue(files: FileList | KbqFileItem[] | null): void {
        // Writes the list directly instead of going through the `files` setter: that setter is the
        // view→model half of the CVA, so routing Angular's model→view callback through it would mark
        // the control dirty and re-emit `valueChanges` on every programmatic value — including the
        // `setValue` that `reset()` runs after `markAsPristine()`. `(filesChange)` is not emitted here
        // either: it reports a user action, not a value the form pushed in.
        // @TODO: remove FileList from arguments since it redundant. It resolves SSR (#DS-4414)
        if (!isPlatformBrowser(this.platformId)) {
            // `FileList` is not a global on the server, so only a plain item list can be written there —
            // which is enough for a pre-populated form to render (#DS-4414).
            this.setFileList(Array.isArray(files) ? files : []);

            return;
        }

        this.setFileList(files instanceof FileList || !files ? this.mapToFileItem(files) : files);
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
    onFileSelectedViaClick({ target }: Event) {
        if (this.disabled) return;

        const filesToAdd = target instanceof HTMLInputElement ? this.mapToFileItem(target.files) : [];

        this.onFileAdded(filesToAdd);
        // allows the same file selection every time user clicks on the control.
        this.renderer.setProperty(target, 'value', null);
    }

    /** @docs-private */
    onFileDropped(files: KbqFile[]) {
        if (this.disabled) return;

        const filesToAdd = this.mapToFileItem(files);

        this.onFileAdded(filesToAdd);
    }

    /** @docs-private */
    deleteFile(index: number, event?: Event, origin?: FocusOrigin): void {
        // Untracked: called from a consumer's `effect()`, the state read on the way — the list, `disabled` — would make
        // the effect run again on every change it makes, and remove the next file.
        untracked(() => this.removeFile(index, event, origin));
    }

    /** Body of `deleteFile()`. */
    private removeFile(index: number, event?: Event, origin?: FocusOrigin): void {
        if (this.disabled) return;

        event?.stopPropagation();

        const removedFile = this.fileList.removeAt(index)[0];

        // An index outside the list removes nothing, so there is no new value to report.
        if (!removedFile) return;

        this.cvaOnChange(this.files);

        this.fileRemoved.emit([removedFile, index]);
        this.filesChange.emit(this.files);
        this.onTouched();

        if (removedFile) {
            this.announce(this.withFileName(this.localeConfiguration().a11y.fileRemoved, removedFile.file.name));
        }

        const remaining = this.files.length;

        // Deleting a row destroys the element that held focus, which would otherwise drop to `<body>`
        // and restart the next Tab from the top of the document (WCAG 2.4.3).
        setTimeout(() => {
            const target =
                remaining === 0
                    ? this.input?.nativeElement
                    : this.fileActions()[Math.min(index, remaining - 1)]?.nativeElement;

            if (target) {
                this.focusMonitor.focusVia(target, origin ?? 'keyboard');
            }
        });
    }

    /**
     * Marks the control touched once focus leaves the whole uploader, so the default
     * `ErrorStateMatcher` shows a `required` error to a user who tabbed through without attaching
     * anything. Moving between the browse link and a remove control stays inside and does not count.
     *
     * @docs-private
     */
    protected onFocusOut({ relatedTarget }: FocusEvent): void {
        if (this.elementRef.nativeElement.contains(relatedTarget as Node | null)) return;

        this.onTouched();
        this.stateChanges.next();
    }

    private mapToFileItem(files: FileList | KbqFile[] | null): KbqFileItem[] {
        if (!files) {
            return [];
        }

        return Array.from(files).map((file: File) => ({
            file,
            loading: new BehaviorSubject<boolean>(false),
            progress: new BehaviorSubject<number>(0)
        }));
    }

    private onFileAdded(selected: KbqFileItem[]) {
        // An interaction can hand over nothing: an empty directory unwraps to zero files. Under the
        // `replace` strategy that used to reach `fileList.replace([])` and wipe a list the user had
        // already built. The drop still counts as an interaction, so the control is marked touched.
        if (!selected.length) {
            this.onTouched();

            return;
        }

        const replace = this.addStrategy() === KbqFileUploadAddStrategy.Replace;
        const accepted = replace ? selected : selected.filter(({ file }) => !this.isDuplicate(file, this.files));

        if (replace) {
            this.fileList.replace(accepted);
        } else {
            this.fileList.addArray(accepted);
        }

        this.cvaOnChange(this.files);

        this.filesAdded.emit(accepted);
        this.filesChange.emit(this.files);
        this.onTouched();

        const discarded = selected.filter((item) => !accepted.includes(item));

        if (discarded.length) {
            this.rejected.emit(discarded.map(({ file }) => file));
        }

        if (accepted.length || discarded.length) {
            const config = this.localeConfiguration().a11y;

            this.announce(
                accepted.map(({ file }) => this.withFileName(config.fileAdded, file.name)).join('. '),
                discarded.length ? config.filesNotAdded : ''
            );
        }
    }

    private isDuplicate(candidate: File, existing: KbqFileItem[]): boolean {
        return existing.some(
            ({ file }) =>
                file.name === candidate.name &&
                file.size === candidate.size &&
                file.lastModified === candidate.lastModified &&
                file.type === candidate.type
        );
    }
}
