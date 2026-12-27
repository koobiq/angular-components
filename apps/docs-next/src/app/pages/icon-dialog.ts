import { DOCUMENT, TitleCasePipe } from '@angular/common';
import {
    afterNextRender,
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    ElementRef,
    inject,
    Injector,
    input,
    output,
    signal,
    type TemplateRef,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqCodeBlockModule } from '@koobiq/components/code-block';
import { KBQ_WINDOW, KbqComponentColors, KbqThemeService } from '@koobiq/components/core';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule, KbqIconRegistry } from '@koobiq/components/icon';
import { KbqLinkModule } from '@koobiq/components/link';
import { type KbqModalRef, KbqModalService } from '@koobiq/components/modal';
import { KbqSelectModule } from '@koobiq/components/select';
import { docsNextIsPlainClick } from '../services/plain-click';
import { DocsNextSiteState } from '../services/site-state';

export const DOCS_NEXT_ICON_STATUS_COLORS = {
    iconNew: 'var(--kbq-foreground-theme)',
    iconUpdated: 'var(--kbq-foreground-success)',
    iconDeprecated: 'var(--kbq-foreground-warning)'
} as const;

export interface DocsNextIcon {
    id: string;
    name: string;
    size: number;
    codepoint: string;
    tags: string[];
    description?: string;
    hasAccentColor?: boolean;
    replacement?: string;
    status?: keyof typeof DOCS_NEXT_ICON_STATUS_COLORS;
}

@Component({
    selector: 'docs-next-icon-dialog',
    imports: [
        TitleCasePipe,
        KbqFormFieldModule,
        KbqSelectModule,
        KbqButtonModule,
        KbqCodeBlockModule,
        KbqIconModule,
        KbqLinkModule
    ],
    templateUrl: './icon-dialog.html',
    styleUrl: './icon-dialog.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextIconDialog {
    protected readonly state = inject(DocsNextSiteState);
    private readonly document = inject(DOCUMENT);
    private readonly window = inject(KBQ_WINDOW);
    private readonly registry = inject(KbqIconRegistry);

    readonly iconLink = input.required<string>();
    readonly icon = input.required<DocsNextIcon>();
    readonly variants = input.required<DocsNextIcon[]>();

    readonly selected = output<string | null>();
    readonly tagSelected = output<string>();

    private readonly preview = viewChild('preview', { read: ElementRef<HTMLElement> });
    private readonly title = viewChild.required<TemplateRef<object>>('title');
    private readonly body = viewChild.required<TemplateRef<object>>('body');
    private readonly footer = viewChild.required<TemplateRef<object>>('footer');

    private readonly hex = signal('');

    protected readonly statusColors = DOCS_NEXT_ICON_STATUS_COLORS;
    protected modal?: KbqModalRef<unknown, string>;
    protected readonly failed = signal(false);
    protected readonly color = signal(KbqComponentColors.Contrast);
    protected readonly colors = [
        KbqComponentColors.Theme,
        KbqComponentColors.Contrast,
        KbqComponentColors.ContrastFade,
        KbqComponentColors.Error,
        KbqComponentColors.Success,
        KbqComponentColors.Warning
    ];
    protected readonly wordSnippet = computed(() => {
        const symbol = String.fromCodePoint(Number(this.icon().codepoint));

        return [{ content: this.hex() ? `[${this.hex()}]${symbol}` : symbol }];
    });
    protected readonly snippets = computed(() => {
        const { id, codepoint, hasAccentColor, replacement } = this.icon();
        const color = this.color();
        const colorAttr = color === KbqComponentColors.Contrast ? '' : ` color="${color}"`;
        const accent = hasAccentColor ? ' style="--icon-accent-color: var(--kbq-icon-theme)"' : '';
        const style = color === KbqComponentColors.Contrast ? '' : ` style="color: var(--kbq-icon-${color})"`;

        return [
            { label: this.state.t('iconName'), files: [{ content: id }] },
            {
                label: 'Angular',
                files: [
                    { language: 'html', content: `<i kbq-icon="kbq-${replacement ?? id}"${colorAttr}${accent}></i>` }
                ]
            },
            { label: 'HTML', files: [{ language: 'html', content: `<i class="kbq kbq-${id}"${style}></i>` }] },
            {
                label: this.state.t('iconCode'),
                files: [{ content: `U+${Number(codepoint).toString(16).toUpperCase()}` }]
            }
        ];
    });

    constructor() {
        const service = inject(KbqModalService);
        const injector = inject(Injector);
        const destroyRef = inject(DestroyRef);
        const theme = inject(KbqThemeService);
        const canvas = this.document.createElement('canvas');

        canvas.width = canvas.height = 1;
        const context = canvas.getContext('2d', { willReadFrequently: true });

        afterRenderEffect(() => {
            this.color();
            theme.currentTheme();
            const preview = this.preview();

            if (!preview || !context) return;

            // Convert the rendered palette color (including OKLCH) to the RGB value used by Word.
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = this.window.getComputedStyle(preview.nativeElement).color;
            context.fillRect(0, 0, 1, 1);
            const rgb = context.getImageData(0, 0, 1, 1).data.slice(0, 3);

            this.hex.set(
                '#' +
                    Array.from(rgb, (channel) => channel.toString(16).padStart(2, '0'))
                        .join('')
                        .toUpperCase()
            );
        });

        afterNextRender(() => {
            this.modal = service.create<unknown, string>({
                injector,
                kbqTitle: this.title(),
                kbqContent: this.body(),
                kbqFooter: this.footer(),
                kbqMaskClosable: true,
                kbqWidth: 'min(var(--kbq-modal-size-medium-width), calc(100vw - 32px))'
            });
            this.modal.afterClose.pipe(takeUntilDestroyed(destroyRef)).subscribe((tag) => {
                if (tag) this.tagSelected.emit(tag);
                else this.selected.emit(null);
            });
        });
    }

    protected switchIcon(event: MouseEvent, id: string): void {
        if (!docsNextIsPlainClick(event)) return;

        event.preventDefault();
        this.failed.set(false);
        this.selected.emit(id);
    }

    protected async download(format: 'svg' | 'png'): Promise<void> {
        const { id, replacement, size } = this.icon();

        this.failed.set(false);

        try {
            const preview = this.preview();

            if (!preview) return;
            const styles = this.window.getComputedStyle(preview.nativeElement);
            const color = styles.color;
            const accent = styles.getPropertyValue('--icon-accent-color');
            const svg = await firstValueFrom(this.registry.getNamedSvgIcon(`kbq-${replacement ?? id}`), {
                defaultValue: null
            });

            if (!svg) throw new Error('SVG unavailable');

            svg.setAttribute('fill', color);
            svg.style.color = color;
            svg.style.setProperty('--icon-accent-color', accent);
            const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.outerHTML)}`;
            const link = this.document.createElement('a');

            link.href = format === 'svg' ? src : await this.png(src, size);
            link.download = `${id}.${format}`;
            link.click();
        } catch {
            this.failed.set(true);
        }
    }

    private async png(src: string, size: number): Promise<string> {
        const image = this.document.createElement('img');

        image.src = src;
        await image.decode();
        const canvas = this.document.createElement('canvas');

        canvas.width = canvas.height = size;
        const context = canvas.getContext('2d');

        if (!context) throw new Error('Canvas unavailable');

        context.drawImage(image, 0, 0, size, size);

        return canvas.toDataURL('image/png');
    }
}
