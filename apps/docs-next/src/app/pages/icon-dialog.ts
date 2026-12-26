import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    type ElementRef,
    inject,
    input,
    output,
    signal,
    viewChild
} from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KBQ_WINDOW } from '@koobiq/components/core';
import { KbqIconButton, KbqIconModule } from '@koobiq/components/icon';
import { KbqLinkModule } from '@koobiq/components/link';
import { docsNextIsPlainClick } from '../services/plain-click';
import { DocsNextSiteState } from '../services/site-state';

export interface DocsNextIcon {
    id: string;
    name: string;
    size: number;
    codepoint: string;
    tags: string[];
    description?: string;
    replacement?: string;
    status?: 'iconNew' | 'iconUpdated' | 'iconDeprecated';
}

@Component({
    selector: 'docs-next-icon-dialog',
    imports: [KbqButtonModule, KbqIconButton, KbqIconModule, KbqLinkModule],
    templateUrl: './icon-dialog.html',
    styleUrl: './icon-dialog.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextIconDialog {
    protected readonly state = inject(DocsNextSiteState);
    private readonly document = inject(DOCUMENT);
    private readonly window = inject(KBQ_WINDOW);

    readonly icon = input.required<DocsNextIcon>();
    readonly variants = input.required<DocsNextIcon[]>();

    readonly selected = output<string | null>();
    readonly tagSelected = output<string>();

    private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

    private timer?: ReturnType<typeof setTimeout>;

    protected readonly copied = signal('');
    protected readonly failed = signal(false);
    protected readonly svg = computed(() => `/assets/SVGIcons/${this.icon().replacement ?? this.icon().id}.svg`);
    protected readonly snippets = computed(() => {
        const { id, codepoint } = this.icon();

        return [
            { label: 'Angular', value: `<i kbq-icon="kbq-${id}"></i>` },
            { label: 'HTML', value: `<i class="kbq kbq-${id}"></i>` },
            { label: this.state.t('iconCode'), value: `U+${Number(codepoint).toString(16).toUpperCase()}` }
        ];
    });

    constructor() {
        afterNextRender(() => this.dialog().nativeElement.showModal());
        inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    }

    protected switchIcon(event: MouseEvent, id: string): void {
        if (!docsNextIsPlainClick(event)) return;

        event.preventDefault();
        this.copied.set('');
        this.failed.set(false);
        this.selected.emit(id);
    }

    protected async copy(value: string): Promise<void> {
        this.failed.set(false);

        try {
            await this.window.navigator.clipboard.writeText(value);
            this.copied.set(value);
            clearTimeout(this.timer);
            this.timer = setTimeout(() => this.copied.set(''), 1800);
        } catch {
            this.failed.set(true);
        }
    }

    protected async downloadPng(): Promise<void> {
        const { id, size } = this.icon();
        const image = this.document.createElement('img');

        this.failed.set(false);
        image.src = this.svg();

        try {
            await image.decode();
            const canvas = this.document.createElement('canvas');

            canvas.width = canvas.height = size;
            const context = canvas.getContext('2d');

            if (!context) throw new Error('Canvas unavailable');

            context.drawImage(image, 0, 0, size, size);
            const link = this.document.createElement('a');

            link.href = canvas.toDataURL('image/png');
            link.download = id + '.png';
            link.click();
        } catch {
            this.failed.set(true);
        }
    }
}
