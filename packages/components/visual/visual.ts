import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    InjectionToken,
    Injector,
    input,
    type InputSignal,
    isDevMode,
    type Provider,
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
    basePath: string
): { src: string; srcset: string; size: number } => {
    const prefix = `${basePath.replace(/\/+$/, '')}/${colorScheme}/${name}`;
    const src = `${prefix}.webp`;

    return { src, srcset: `${src} 1x, ${prefix}@2x.webp 2x`, size: kbqVisualSizeByName[name] };
};

/**
 * A library picture from `@koobiq/visuals` for the current color scheme.
 *
 * `name` is a Visual Name from `@koobiq/visuals/types`, such as `empty_192`.
 * A name the catalog does not list renders nothing.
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
    templateUrl: './visual.html',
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
     * URL prefix of the served visual files. Defaults to `KBQ_VISUAL_BASE_PATH`.
     * An empty or whitespace value falls back to the provider.
     */
    readonly basePath = input<string | undefined>(undefined);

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

        return visualFile(name, colorScheme, basePath);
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
}
