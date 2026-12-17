import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    Directive,
    effect,
    inject,
    InjectionToken,
    Injector,
    input,
    type InputSignal,
    isDevMode,
    type Provider,
    signal,
    TemplateRef,
    ViewEncapsulation
} from '@angular/core';
import { type KbqThemeColorScheme, KbqThemeService } from '@koobiq/components/core';
import { type KbqVisualName, kbqVisualSizeByName } from '@koobiq/visuals/types';
import { kbqVisualWarnings } from './visual-warnings';

/** URL prefix of the served `light/` and `dark/` visual files. */
export const KBQ_VISUAL_BASE_PATH = new InjectionToken<string>('KBQ_VISUAL_BASE_PATH');

/** Configuration of `kbqVisualProvider`. */
export type KbqVisualConfig = {
    /** Directory that contains `light/` and `dark/`. */
    basePath: string;
};

/** Sets `KBQ_VISUAL_BASE_PATH` for the application. */
export const kbqVisualProvider = (config: KbqVisualConfig): Provider => ({
    provide: KBQ_VISUAL_BASE_PATH,
    useValue: config.basePath
});

/**
 * Template shown when the Visual file is missing or fails to load.
 *
 * ```html
 * <kbq-visual name="empty_192" alt="No groups">
 *   <ng-template kbqVisualFallback>
 *     Custom placeholder
 *   </ng-template>
 * </kbq-visual>
 * ```
 */
@Directive({
    selector: 'ng-template[kbqVisualFallback]'
})
export class KbqVisualFallback {
    /** Template projected when the Visual file is missing or fails to load. */
    readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
}

const isCatalogName = (name: string): name is KbqVisualName => Object.hasOwn(kbqVisualSizeByName, name);

const isColorScheme = (value: string | undefined | null): value is KbqThemeColorScheme =>
    value === 'light' || value === 'dark';

const resolveVisualBasePath = (
    inputPath: string | undefined | null,
    configuredPath: string | undefined | null
): string | undefined => inputPath?.trim() || configuredPath?.trim() || undefined;

/** URL of a catalog name for one color scheme, plus the retina `srcset`. */
const visualFile = (
    name: KbqVisualName,
    colorScheme: KbqThemeColorScheme,
    basePath: string,
    sizesHint: string | undefined
): { src: string; srcset: string; size: number; sizes: string } => {
    const size = kbqVisualSizeByName[name];
    const prefix = `${basePath.replace(/\/+$/, '')}/${colorScheme}/${name}`;
    const src = `${prefix}.webp`;
    const sizes = sizesHint?.trim() || `${size}px`;

    return {
        src,
        srcset: `${src} ${size}w, ${prefix}@2x.webp ${size * 2}w`,
        size,
        sizes
    };
};

/**
 * A library picture from `@koobiq/visuals` for the current color scheme.
 *
 * `name` is a Visual Name from `@koobiq/visuals/types`, such as `empty_192`.
 * A name the catalog does not list, a missing base path, or a file that fails
 * to load projects `kbqVisualFallback` when the consumer provides one.
 *
 * There is no default base path. Set `kbqVisualProvider({ basePath })` or the
 * `basePath` input. `basePath` is a trusted URL prefix of the served `light/`
 * and `dark/` `.webp` files, including the retina `@2x` pair. `@koobiq/visuals`
 * is an optional peer; `ng add` does not install it.
 *
 * A pinned `colorScheme` does not construct `KbqThemeService`.
 *
 * ```html
 * <kbq-visual
 *   name="empty_192"
 *   alt="No groups"
 *   basePath="https://koobiq.io/assets/images"
 * />
 * ```
 */
@Component({
    selector: 'kbq-visual',
    imports: [NgTemplateOutlet],
    template: `
        @if (source(); as picture) {
            @if (failedSrc() === picture.src) {
                <ng-container [ngTemplateOutlet]="fallback()?.templateRef ?? null" />
            } @else {
                <!-- eslint-disable @angular-eslint/template/prefer-ngsrc -- src/srcset built from @koobiq/visuals catalog; NgOptimizedImage would need a loader -->
                <img
                    decoding="async"
                    loading="lazy"
                    [alt]="alt()"
                    [height]="picture.size"
                    [sizes]="picture.sizes"
                    [src]="picture.src"
                    [srcset]="picture.srcset"
                    [width]="picture.size"
                    (error)="onImageError(picture.src)"
                />
                <!-- eslint-enable @angular-eslint/template/prefer-ngsrc -->
            }
        } @else {
            <ng-container [ngTemplateOutlet]="fallback()?.templateRef ?? null" />
        }
    `,
    styleUrl: './visual.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-visual'
    },
    exportAs: 'kbqVisual'
})
export class KbqVisual {
    private readonly injector = inject(Injector);
    private readonly configuredBasePath = inject(KBQ_VISUAL_BASE_PATH, { optional: true });

    /** Visual Name from `@koobiq/visuals/types`. */
    readonly name: InputSignal<KbqVisualName> = input.required<KbqVisualName>();

    /** Text alternative of the picture. */
    readonly alt = input.required<string>();

    /**
     * Color scheme of the file. Defaults to `KbqThemeService.colorScheme`,
     * which constructs the service and applies the theme.
     */
    readonly colorScheme = input<KbqThemeColorScheme | undefined>(undefined);

    /**
     * Native `sizes` hint for which `srcset` file to download. Defaults to the
     * catalog size in pixels. Set a CSS length when the picture is shown
     * smaller, for example `80px`.
     */
    readonly sizes = input<string | undefined>(undefined);

    /**
     * URL prefix of the served visual files. Defaults to `KBQ_VISUAL_BASE_PATH`.
     * An empty or whitespace value falls back to the provider.
     */
    readonly basePath = input<string | undefined>(undefined);

    /** @docs-private */
    protected readonly fallback = contentChild(KbqVisualFallback);

    /** @docs-private */
    protected readonly failedSrc = signal<string | null>(null);

    /** @docs-private */
    protected readonly source = computed(() => {
        const name = this.name();
        const basePath = resolveVisualBasePath(this.basePath(), this.configuredBasePath);

        if (!basePath || !isCatalogName(name)) return null;

        const pinned = this.colorScheme();
        const colorScheme = isColorScheme(pinned)
            ? pinned
            : pinned === undefined
              ? this.injector.get(KbqThemeService).colorScheme()
              : null;

        if (!colorScheme) return null;

        return visualFile(name, colorScheme, basePath, this.sizes());
    });

    constructor() {
        if (!isDevMode()) return;

        effect(() => {
            const name = this.name();
            const basePath = resolveVisualBasePath(this.basePath(), this.configuredBasePath);
            const pinned = this.colorScheme();

            if (!basePath && !kbqVisualWarnings.missingBasePath) {
                kbqVisualWarnings.missingBasePath = true;
                // eslint-disable-next-line no-console
                console.warn('KbqVisual: provide kbqVisualProvider or set basePath.');
            }

            if (pinned !== undefined && !isColorScheme(pinned) && !kbqVisualWarnings.invalidColorSchemes.has(pinned)) {
                kbqVisualWarnings.invalidColorSchemes.add(pinned);
                // eslint-disable-next-line no-console
                console.warn('KbqVisual: colorScheme must be "light" or "dark".');
            }

            if (isCatalogName(name) || kbqVisualWarnings.names.has(name)) return;

            kbqVisualWarnings.names.add(name);
            // eslint-disable-next-line no-console
            console.warn(`KbqVisual: "${name}" is not in the catalog.`);
        });
    }

    /** @docs-private */
    protected onImageError(src: string): void {
        this.failedSrc.set(src);
    }
}
