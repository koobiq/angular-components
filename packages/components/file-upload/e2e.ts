import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    inject,
    Renderer2,
    signal,
    viewChild
} from '@angular/core';
import {
    type AbstractControl,
    FormControl,
    type FormGroupDirective,
    FormsModule,
    type NgForm,
    ReactiveFormsModule,
    Validators
} from '@angular/forms';
import { BehaviorSubject } from 'rxjs';
import { KbqButton } from '@koobiq/components/button';
import type { ErrorStateMatcher } from '@koobiq/components/core';
import {
    type KbqFileItem,
    KbqFileUploadAllowedType,
    type KbqFileUploadAllowedTypeValues,
    KbqFileUploadModule,
    KbqFullScreenDropzoneService,
    KbqLocalDropzone
} from '@koobiq/components/file-upload';
import { KbqError, KbqHint, KbqLabel } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { kbqScrollbarOptionsProvider } from '@koobiq/components/scrollbar';

type SingleUploadState = {
    file: KbqFileItem | null;
    disabled?: boolean;
    error?: boolean;
    dragover?: boolean;
    icon?: string;
    showFileSize?: boolean;
    className?: string;
    allowed?: KbqFileUploadAllowedTypeValues;
};

type MultipleUploadState = {
    files: KbqFileItem[];
    disabled?: boolean;
    error?: boolean;
    dragover?: boolean;
    icon?: string;
    className?: string;
    size?: 'compact' | 'default';
    type?: 'error';
    allowed?: KbqFileUploadAllowedTypeValues;
};

class CustomErrorStateMatcher implements ErrorStateMatcher {
    isErrorState(_control: AbstractControl | null, _form: FormGroupDirective | NgForm | null): boolean {
        return true;
    }
}

@Component({
    selector: 'e2e-file-upload-state-and-style',
    imports: [
        KbqFileUploadModule,
        ReactiveFormsModule,
        KbqIconModule,
        FormsModule
    ],
    template: `
        <div>
            <table data-testid="e2eSingleFileUploadTable">
                @for (row of singleFileUploadRows; track $index) {
                    <tr>
                        @for (cell of row; track $index) {
                            <td>
                                <!-- ngModel alone: a [file] binding beside a form control would be two
                                     sources of truth for one component, and the form is the one that wins. -->
                                <kbq-file-upload
                                    [allowed]="cell.allowed ?? kbqFileUploadAllowedTypes.File"
                                    [class]="cell.className"
                                    [showFileSize]="cell.showFileSize ?? true"
                                    [disabled]="!!cell.disabled"
                                    [class.dev-error]="!!cell.error"
                                    [class.dev-dragover]="!!cell.dragover"
                                    [errorStateMatcher]="getErrorStateMatcher(!!cell.error)"
                                    [(ngModel)]="cell.file"
                                >
                                    <i kbq-icon="" [class]="cell.icon || iconClass.default"></i>
                                </kbq-file-upload>
                            </td>
                        }
                    </tr>
                }
            </table>
        </div>

        <div>
            <table data-testid="e2eMultipleFileUploadTable">
                @for (row of multipleFileUploadRows; track $index) {
                    <tr>
                        @for (cell of row; track $index) {
                            <td>
                                <kbq-multiple-file-upload
                                    [allowed]="cell.allowed ?? kbqFileUploadAllowedTypes.File"
                                    [class]="cell.className"
                                    [class.dev-error]="!!cell.error"
                                    [class.dev-dragover]="!!cell.dragover"
                                    [files]="cell.files"
                                    [disabled]="cell.disabled || false"
                                    [size]="cell.size || 'default'"
                                    [errorStateMatcher]="getErrorStateMatcher(!!cell.error)"
                                >
                                    <ng-template #kbqFileIcon>
                                        <i kbq-icon="" [class]="cell.icon || iconClass.default"></i>
                                    </ng-template>
                                </kbq-multiple-file-upload>
                            </td>
                        }
                    </tr>
                }
            </table>
        </div>

        @if (longNameRowsShown()) {
            <!--
                Deliberately outside both tables: a td under table-layout auto grows to max-content, which hands
                the row all the width it asks for and hides the very overflow this case exists to catch. 320px is
                the design minimum the empty state renders at
                (--kbq-file-upload-size-multiple-big-container-min-width); once a file is present the component
                sets no minimum of its own, so the wrapper below is what pins the width.
            -->
            <div style="width: 320px" data-testid="e2eMultipleFileUploadLongName">
                <kbq-multiple-file-upload [files]="longNameFiles">
                    <ng-template #kbqFileIcon>
                        <i kbq-icon="" [class]="iconClass.default"></i>
                    </ng-template>
                </kbq-multiple-file-upload>
            </div>

            <!-- The single-file variant lays the name out through the same directive, at the same width. -->
            <div style="width: 320px" data-testid="e2eSingleFileUploadLongName">
                <kbq-file-upload [file]="longNameFiles[0]">
                    <i kbq-icon="" [class]="iconClass.default"></i>
                </kbq-file-upload>
            </div>
        }

        <!--
            The rows above are rendered on demand rather than with the page, so that a spec can load the
            fonts they are measured in first — see e2eWaitForFonts. Same shape as the dropzone triggers in
            the fixture below. It sits after them so that showing it leaves their offset, and with it the
            rasterization of their dashed border, exactly where it was.
        -->
        <button type="button" data-testid="e2eLongNameTrigger" (click)="longNameRowsShown.set(true)">
            Show long name rows
        </button>

        <div>
            <table data-testid="e2eFileUploadProgressTable">
                <tr>
                    <td>
                        <kbq-file-upload [file]="determinateFile">
                            <i kbq-icon="" [class]="iconClass.default"></i>
                        </kbq-file-upload>
                    </td>
                    <td>
                        <kbq-file-upload progressMode="indeterminate" [file]="indeterminateFile">
                            <i kbq-icon="" [class]="iconClass.default"></i>
                        </kbq-file-upload>
                    </td>
                    <td class="dev-focused-link">
                        <kbq-file-upload [file]="null">
                            <i kbq-icon="" [class]="iconClass.default"></i>
                        </kbq-file-upload>
                    </td>
                </tr>
                <tr>
                    <td>
                        <kbq-multiple-file-upload [files]="determinateFiles">
                            <ng-template #kbqFileIcon>
                                <i kbq-icon="" [class]="iconClass.default"></i>
                            </ng-template>
                        </kbq-multiple-file-upload>
                    </td>
                    <td>
                        <kbq-multiple-file-upload progressMode="indeterminate" [files]="indeterminateFiles">
                            <ng-template #kbqFileIcon>
                                <i kbq-icon="" [class]="iconClass.default"></i>
                            </ng-template>
                        </kbq-multiple-file-upload>
                    </td>
                    <td class="dev-focused-link">
                        <kbq-multiple-file-upload size="compact" [files]="noFiles">
                            <ng-template #kbqFileIcon>
                                <i kbq-icon="" [class]="iconClass.default"></i>
                            </ng-template>
                        </kbq-multiple-file-upload>
                    </td>
                </tr>
            </table>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l kbq-layout-margin-bottom-l kbq-layout-column',
        'data-testid': 'e2eFileUploadStateAndStyle'
    }
})
export class E2eFileUploadStateAndStyle {
    private readonly renderer = inject(Renderer2);
    private readonly document = inject(DOCUMENT);

    protected readonly iconClass = { error: 'kbq-circle-info_16', default: 'kbq-file-o_16' };

    // Held as fields rather than built in the template: the uploads take the value by reference, and a
    // fresh object per change-detection pass would restart the spinner on every frame.
    protected readonly determinateFile: KbqFileItem = {
        file: new File(['test'] satisfies BlobPart[], 'determinate.file'),
        loading: new BehaviorSubject<boolean>(true),
        progress: new BehaviorSubject<number>(40)
    };
    protected readonly indeterminateFile: KbqFileItem = {
        file: new File(['test'] satisfies BlobPart[], 'indeterminate.file'),
        loading: new BehaviorSubject<boolean>(true),
        progress: new BehaviorSubject<number>(0)
    };
    protected readonly determinateFiles: KbqFileItem[] = [this.determinateFile];
    protected readonly indeterminateFiles: KbqFileItem[] = [this.indeterminateFile];
    protected readonly noFiles: KbqFileItem[] = [];
    protected readonly singleFileUploadRows: SingleUploadState[][] = [
        // Simple (no file selected)
        [
            { file: null },
            { file: null, disabled: true },
            { file: null, icon: this.iconClass.error, error: true },
            { file: null, dragover: true }
        ],

        // File picker allowed types
        [
            { file: null, allowed: KbqFileUploadAllowedType.Folder },
            { file: null, allowed: KbqFileUploadAllowedType.Mixed },
            { file: null, allowed: KbqFileUploadAllowedType.File }
        ],
        // File selected, fileSize shown
        [
            { file: this.testKbqFileItem },
            { file: this.testKbqFileItem, disabled: true },
            { file: this.testKbqFileItem, icon: this.iconClass.error, error: true },
            { file: this.testKbqFileItem, dragover: true }
        ],

        // File selected, fileSize hidden
        [
            { file: this.testKbqFileItem, showFileSize: false },
            { file: this.testKbqFileItem, showFileSize: false, disabled: true },
            {
                file: this.testKbqFileItem,
                icon: this.iconClass.error,
                showFileSize: false,
                error: true
            },
            {
                file: this.testKbqFileItem,
                icon: this.iconClass.default,
                showFileSize: false,
                dragover: true
            }
        ],
        [
            { file: this.testKbqFileItem, showFileSize: false, className: 'dev-focused' },
            { file: this.testKbqFileItem, showFileSize: true, className: 'dev-focused' },
            { file: this.testKbqFileItem, showFileSize: true, className: 'dev-focused', error: true },
            { file: this.testKbqFileItem, showFileSize: true, className: 'dev-focused', dragover: true }
        ]
    ];
    protected readonly multipleFileUploadRows: MultipleUploadState[][] = [
        // Row 1: No file selected
        [
            { files: [] },
            { files: [], disabled: true },
            { files: [], icon: this.iconClass.error, error: true },
            { files: [], dragover: true }
        ],
        [
            { files: [], allowed: KbqFileUploadAllowedType.Folder },
            { files: [], allowed: KbqFileUploadAllowedType.Mixed },
            { files: [], allowed: KbqFileUploadAllowedType.File }
        ],
        // Row 2: File selected
        [
            { files: [this.testKbqFileItem] },
            { files: [this.testKbqFileItem], disabled: true },
            { files: [this.testKbqFileItem], type: 'error' },
            { files: [this.testKbqFileItem], dragover: true }
        ],
        // Row 3: Compact, no file selected
        [
            { files: [], size: 'compact' },
            { files: [], size: 'compact', disabled: true },
            { files: [], icon: this.iconClass.error, size: 'compact', error: true },
            { files: [], size: 'compact', dragover: true }
        ],
        // Row 4: Misc
        [
            { files: [this.testKbqFileItem], icon: this.iconClass.error, type: 'error', dragover: true },
            { files: [this.testKbqFileItem], className: 'dev-focused' },
            { files: [this.testKbqFileItem], className: 'dev-focused', type: 'error' },
            { files: [this.testKbqFileItem], className: 'dev-focused', type: 'error', dragover: true }
        ],
        [
            { files: [this.testKbqFileItem], className: 'dev-hover' },
            { files: [this.testKbqFileItem], className: 'dev-hover', error: true },
            { files: [this.testKbqFileItem], className: 'dev-hover', type: 'error' },
            { files: [this.testKbqFileItem], className: 'dev-hover', type: 'error', dragover: true }
        ],
        [
            { files: [this.testKbqFileItem], className: 'dev-hover', error: true, type: 'error' },
            { files: [this.testKbqFileItem], className: 'dev-hover', dragover: true }
        ]
    ];
    protected readonly longNameFiles: KbqFileItem[] = [
        {
            file: new File(
                ['test'] satisfies BlobPart[],
                'очень-длинное-название-файла-которое-точно-не-влезает-в-контейнер.pdf'
            )
        }
    ];

    /**
     * `KbqEllipsisCenterDirective` picks the split point from the width the name rendered at, once, as the
     * row is created, and re-measures only when the row's own width changes — so a row rendered before the
     * webfonts have swapped in keeps a split derived from the fallback metrics, and nothing takes that back
     * unless a neighbour's width happens to move. Rendering the rows on demand lets a spec put the fonts in
     * the page first, which is the only point at which that measurement can be influenced from outside.
     */
    protected readonly longNameRowsShown = signal(false);
    protected readonly kbqFileUploadAllowedTypes = KbqFileUploadAllowedType;

    protected get testKbqFileItem(): KbqFileItem {
        return { file: new File(['test'] satisfies BlobPart[], 'test.file') } satisfies KbqFileItem;
    }

    constructor() {
        afterNextRender(() => {
            this.document
                .querySelectorAll('.dev-dragover .kbq-file-upload')
                .forEach((el) => this.renderer.addClass(el, 'kbq-file-drop_dragover'));

            this.document
                .querySelectorAll('.dev-error .kbq-file-upload')
                .forEach((el) => this.renderer.addClass(el, 'kbq-error'));

            this.document.querySelectorAll<HTMLElement>('.dev-focused .kbq-file-upload__action').forEach((button) => {
                button.classList.add('cdk-focused');
                button.classList.add('cdk-keyboard-focused');
            });

            this.document.querySelectorAll<HTMLElement>('.dev-hover .kbq-file-upload__item').forEach((item) => {
                item.classList.add('kbq-hovered');
            });

            // Keyboard focus lands on the hidden file input, and the label around the browse link shows it
            this.document.querySelectorAll<HTMLElement>('.dev-focused-link .kbq-file-loader').forEach((loader) => {
                loader.classList.add('cdk-focused');
                loader.classList.add('cdk-keyboard-focused');
            });

            // The single-file upload clears the classes applied above once its own focus monitor
            // runs, so they have to be put back after it rather than only in `afterNextRender`.
            setTimeout(() => {
                this.document
                    .querySelectorAll<HTMLElement>('.kbq-single-file-upload.dev-focused .kbq-file-upload__action')
                    .forEach((button) => {
                        button.classList.add('cdk-focused');
                        button.classList.add('cdk-keyboard-focused');
                    });

                this.document.querySelectorAll<HTMLElement>('.dev-focused-link .kbq-file-loader').forEach((loader) => {
                    loader.classList.add('cdk-focused');
                    loader.classList.add('cdk-keyboard-focused');
                });

                // Set last, so the spec has one signal that is reachable only after the re-application
                // above. Counting undecorated elements cannot serve: that count is zero both here and
                // in the window before the focus monitor clears them.
                this.document
                    .querySelectorAll('[data-testid="e2eFileUploadStateAndStyle"]')
                    .forEach((host) => this.renderer.setAttribute(host, 'data-e2e-decorated', ''));
            });
        });

        this.multipleFileUploadRows.forEach((row) =>
            row.forEach((cell) => {
                if (cell?.type !== 'error') return;

                cell.files.forEach((file) => (file.hasError = true));
            })
        );
    }

    getErrorStateMatcher(isError: boolean): any {
        return isError ? new CustomErrorStateMatcher() : null;
    }
}

@Component({
    selector: 'e2e-file-upload-dropzone',
    imports: [
        KbqButton,
        KbqLocalDropzone
    ],
    template: `
        <div class="kbq-layout-row">
            <button
                kbq-button
                class="e2e-dropzone-trigger"
                data-testid="e2eLocalDropzoneTrigger"
                (click)="localDropzone().open({ title: 'Local Dropzone', caption: 'caption' })"
            >
                Show Local Dropzone
            </button>
            <button
                kbq-button
                class="e2e-dropzone-trigger"
                data-testid="e2eFullScreenDropzoneTrigger"
                (click)="
                    fullScreenDropzoneService.open({
                        title: 'Full-screen dropzone',
                        caption: 'caption',
                        size: 'normal'
                    })
                "
            >
                Show FullScreen Dropzone
            </button>
        </div>

        <span>
            In computing, a denial-of-service attack (DoS attack) is a cyber-attack in which the perpetrator seeks to
            make a machine or network resource unavailable to its intended users by temporarily or indefinitely
            disrupting services of a host connected to a network. Denial of service is typically accomplished by
            flooding the targeted machine or resource with superfluous requests in an attempt to overload systems and
            prevent some or all legitimate requests from being fulfilled. The range of attacks varies widely, spanning
            from inundating a server with millions of requests to slow its performance, overwhelming a server with a
            substantial amount of invalid data, to submitting requests with an illegitimate IP address.
        </span>

        <div
            #dropzoneElement
            style="height: 300px; width: 300px"
            data-testid="e2eLocalDropzoneArea"
            kbqLocalDropzone
        ></div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-l kbq-layout-margin-bottom-l kbq-layout-column',
        'data-testid': 'e2eFileUploadDropzone'
    }
})
export class E2eFileUploadDropzone {
    protected readonly fullScreenDropzoneService = inject(KbqFullScreenDropzoneService);

    protected readonly localDropzone = viewChild.required(KbqLocalDropzone);
}

@Component({
    selector: 'e2e-file-upload-with-hint',
    imports: [KbqFileUploadModule, KbqHint],
    template: `
        <div class="e2e-grid" data-testid="e2eScreenshotTarget">
            @for (state of states; track state) {
                <kbq-single-file-upload [disabled]="state === 'disabled'">
                    <kbq-hint>Hint</kbq-hint>
                    <kbq-hint color="error">Colored hint</kbq-hint>
                </kbq-single-file-upload>

                <kbq-multiple-file-upload [disabled]="state === 'disabled'">
                    <kbq-hint>Hint</kbq-hint>
                    <kbq-hint color="error">Colored hint</kbq-hint>
                </kbq-multiple-file-upload>
            }
        </div>
    `,
    styles: `
        .e2e-grid {
            display: inline-grid;
            grid-template-columns: repeat(2, 320px);
            gap: var(--kbq-size-l);
            align-items: start;
            padding: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFileUploadWithHint'
    }
})
export class E2eFileUploadWithHint {
    protected readonly states = ['normal', 'disabled'] as const;
}

@Component({
    selector: 'e2e-file-upload-field',
    imports: [
        KbqFileUploadModule,
        KbqError,
        KbqHint,
        KbqLabel,
        ReactiveFormsModule
    ],
    template: `
        <div class="e2e-grid" data-testid="e2eScreenshotTarget">
            <kbq-single-file-upload showRequiredMarker [formControl]="requiredSingle">
                <kbq-label>Attachment</kbq-label>
                <kbq-hint>Up to 5 MB</kbq-hint>
            </kbq-single-file-upload>

            <kbq-single-file-upload showRequiredMarker [formControl]="invalidSingle">
                <kbq-label>Attachment</kbq-label>
                <kbq-error>File required</kbq-error>
                <kbq-hint>Up to 5 MB</kbq-hint>
            </kbq-single-file-upload>

            <kbq-multiple-file-upload showRequiredMarker size="compact" [formControl]="requiredMultiple">
                <kbq-label>Attachments</kbq-label>
                <kbq-hint>Up to 5 MB</kbq-hint>
            </kbq-multiple-file-upload>

            <kbq-multiple-file-upload showRequiredMarker size="compact" [formControl]="invalidMultiple">
                <kbq-label>Attachments</kbq-label>
                <kbq-error>File required</kbq-error>
                <kbq-hint>Up to 5 MB</kbq-hint>
            </kbq-multiple-file-upload>
        </div>
    `,
    styles: `
        .e2e-grid {
            display: inline-grid;
            grid-template-columns: repeat(2, 280px);
            gap: var(--kbq-size-l);
            align-items: start;
            padding: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFileUploadField'
    }
})
export class E2eFileUploadField {
    protected readonly requiredSingle = new FormControl<KbqFileItem | null>(null, Validators.required);
    protected readonly requiredMultiple = new FormControl<KbqFileItem[] | null>(null, Validators.required);
    protected readonly invalidSingle = new FormControl<KbqFileItem | null>(null, Validators.required);
    protected readonly invalidMultiple = new FormControl<KbqFileItem[] | null>(null, Validators.required);

    constructor() {
        this.invalidSingle.markAsTouched();
        this.invalidMultiple.markAsTouched();
    }
}

@Component({
    selector: 'e2e-file-upload-scrollbar-flash',
    imports: [KbqFileUploadModule],
    template: `
        <kbq-multiple-file-upload
            class="e2e-file-upload"
            data-testid="e2eFileUploadFlashOverflowing"
            [files]="overflowingFiles"
        />

        <kbq-multiple-file-upload
            class="e2e-file-upload"
            data-testid="e2eFileUploadFlashFitting"
            [files]="fittingFiles"
        />
    `,
    styles: `
        :host {
            display: flex;
            gap: var(--kbq-size-l);
            padding: var(--kbq-size-m);
        }

        /* The list has no height cap by default (--kbq-file-upload-size-multiple-max-height is unset),
           so it would simply grow to fit every row and never scroll. */
        .e2e-file-upload {
            --kbq-file-upload-size-multiple-max-height: 120px;

            width: 320px;
        }
    `,
    providers: [
        // The reveal lasts hideDelay and nothing brings it back, so the default second would make this
        // a race against page load rather than a test of the behaviour.
        kbqScrollbarOptionsProvider({ hideDelay: 5000 })
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFileUploadScrollbarFlash'
    }
})
export class E2eFileUploadScrollbarFlash {
    // Against the 120px cap the fixture sets: this many rows overflow it, a single one does not.
    protected readonly overflowingFiles: KbqFileItem[] = Array.from({ length: 12 }, (_, index) => ({
        file: new File(['test'], `file-${index}.txt`)
    }));
    protected readonly fittingFiles: KbqFileItem[] = [{ file: new File(['test'], 'file.txt') }];
}

@Component({
    selector: 'e2e-file-upload-compact-files',
    imports: [KbqFileUploadModule, KbqIconModule],
    template: `
        <div class="e2e-grid" data-testid="e2eScreenshotTarget">
            <kbq-multiple-file-upload size="compact" [files]="files">
                <ng-template #kbqFileIcon>
                    <i kbq-icon="kbq-file-o_16"></i>
                </ng-template>
            </kbq-multiple-file-upload>
        </div>
    `,
    styles: `
        .e2e-grid {
            display: inline-block;
            width: 320px;
            padding: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFileUploadCompactFiles'
    }
})
export class E2eFileUploadCompactFiles {
    protected readonly files: KbqFileItem[] = [{ file: new File(['test'], 'test.file') }];
}
