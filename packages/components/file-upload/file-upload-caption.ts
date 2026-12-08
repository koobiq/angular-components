import { CdkMonitorFocus } from '@angular/cdk/a11y';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    output,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { KbqLink } from '@koobiq/components/link';
import type { KbqFileUploadCaptionContext } from './file-upload';
import { KbqFileLoader } from './primitives';

/**
 * Localized dropzone caption: the text around the browse links, plus the links themselves.
 *
 * @internal
 */
@Component({
    selector: 'kbq-file-upload-caption',
    imports: [
        CdkMonitorFocus,
        KbqFileLoader,
        KbqLink
    ],
    template: `
        @let current = context();
        @if (current.captionText) {
            {{ current.captionText }}
        }
        @if (current.browseLink) {
            <label
                kbqFileLoader
                cdkMonitorSubtreeFocus
                [onlyDirectory]="null"
                [accept]="accept()"
                [disabled]="disabled()"
                [describedBy]="describedBy()"
                [labelledBy]="browseFileLabelledBy()"
                [required]="required()"
                [invalid]="invalid()"
                [for]="inputId()"
                [multiple]="multiple() || null"
                (fileChange)="fileChange.emit($event)"
            >
                <span
                    class="kbq-file-upload__browse-link"
                    kbqLink
                    size="normal"
                    [disabled]="disabled()"
                    [tabIndex]="-1"
                    [id]="browseFileLinkId()"
                >
                    {{ current.browseLink }}
                </span>
            </label>
        }
        @if (current.captionTextSeparator) {
            {{ current.captionTextSeparator }}
        }
        @if (current.browseLinkFolder) {
            <label
                kbqFileLoader
                cdkMonitorSubtreeFocus
                [onlyDirectory]="true"
                [disabled]="disabled()"
                [describedBy]="describedBy()"
                [labelledBy]="browseFolderLabelledBy()"
                [required]="required()"
                [invalid]="invalid()"
                [for]="current.browseLink ? folderFileInputId() : inputId()"
                (fileChange)="fileChange.emit($event)"
            >
                <span
                    class="kbq-file-upload__browse-link"
                    kbqLink
                    size="normal"
                    [disabled]="disabled()"
                    [tabIndex]="-1"
                    [id]="browseFolderLinkId()"
                >
                    {{ current.browseLinkFolder }}
                </span>
            </label>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-file-upload-caption',
        style: 'display: contents'
    }
})
export class KbqFileUploadCaption {
    /** Split locale strings that the caption interpolates around the browse links. */
    readonly context = input.required<KbqFileUploadCaptionContext>();

    /** Whether the file browse input accepts more than one file. Defaults to `false`. */
    readonly multiple = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** `accept` attribute of the file browse input. */
    readonly accept = input<string | null>(null);

    /** Whether the browse links are disabled. Defaults to `false`. */
    readonly disabled = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** `aria-describedby` of the file inputs. */
    readonly describedBy = input<string | null>(null);

    /** `aria-labelledby` of the file input the field label names. */
    readonly labelledBy = input<string | null>(null);

    /** Whether the file inputs are required. Defaults to `false`. */
    readonly required = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** Whether the file inputs are invalid. Defaults to `false`. */
    readonly invalid = input<boolean, boolean | string | null | undefined>(false, { transform: booleanAttribute });

    /** `id` of the file browse input. */
    readonly inputId = input<string | null>(null);

    /** Emits when a file is chosen through a browse link. */
    readonly fileChange = output<Event>();

    /** File loader of the browse-file link, or of the folder link when that is the only one. */
    readonly fileLoader = viewChild(KbqFileLoader);

    /** Id of the folder browse input when the file link is also shown. @docs-private */
    protected readonly folderFileInputId = computed(() => {
        const id = this.inputId();

        return id ? `${id}-folder` : null;
    });

    /** @docs-private */
    protected readonly browseFileLinkId = computed(() => {
        const id = this.inputId();

        return id ? `${id}-browse` : null;
    });

    /** @docs-private */
    protected readonly browseFolderLinkId = computed(() => {
        const id = this.inputId();

        return id ? `${id}-browse-folder` : null;
    });

    /** @docs-private */
    protected readonly browseFileLabelledBy = computed(() =>
        joinLabelledBy(this.labelledBy(), this.browseFileLinkId())
    );

    /** @docs-private */
    protected readonly browseFolderLabelledBy = computed(() =>
        joinLabelledBy(this.labelledBy(), this.browseFolderLinkId())
    );
}

function joinLabelledBy(fieldLabelId: string | null, actionLabelId: string | null): string | null {
    const ids = [fieldLabelId, actionLabelId].filter(Boolean);

    return ids.length ? ids.join(' ') : null;
}
