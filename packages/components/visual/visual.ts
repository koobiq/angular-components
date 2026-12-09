import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    InjectionToken,
    input,
    isDevMode,
    type Provider,
    ViewEncapsulation
} from '@angular/core';
import { type KbqThemeColorScheme, KbqThemeService } from '@koobiq/components/core';
import type { VisualName, VisualSize } from '@koobiq/visuals/types';
import { isVisualPair } from '@koobiq/visuals/types';

/** URL prefix of the served `light/` and `dark/` visual files. Defaults to `assets/images`. */
export const KBQ_VISUAL_BASE_PATH = new InjectionToken<string>('KBQ_VISUAL_BASE_PATH', {
    providedIn: 'root',
    factory: () => 'assets/images'
});

/** Sets `KBQ_VISUAL_BASE_PATH` for the application. */
export const kbqVisualProvider = (config: { basePath: string }): Provider => ({
    provide: KBQ_VISUAL_BASE_PATH,
    useValue: config.basePath
});

const reportedPairs = new Set<string>();

type VisualSizeInput = VisualSize | `${VisualSize}`;

const visualSizeAttribute = (value: VisualSizeInput): VisualSize => Number(value) as VisualSize;

/** URL of a catalog pair for one color scheme, plus the retina `srcset`. */
const visualFile = (
    name: VisualName,
    size: VisualSize,
    colorScheme: KbqThemeColorScheme,
    basePath: string
): { src: string; srcset: string } => {
    const prefix = `${basePath.replace(/\/+$/, '')}/${colorScheme}/${name}_${size}`;
    const src = `${prefix}.webp`;

    return { src, srcset: `${src} 1x, ${prefix}@2x.webp 2x` };
};

/**
 * A library picture from `@koobiq/visuals` for the current color scheme.
 *
 * `name` and `size` select a file from `@koobiq/visuals/types`. A pair the catalog does not list renders nothing.
 *
 * ```html
 * <kbq-visual name="empty" size="192" alt="No groups" />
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
    private readonly theme = inject(KbqThemeService);
    private readonly configuredBasePath = inject(KBQ_VISUAL_BASE_PATH);

    /** Visual name from `@koobiq/visuals/types`. */
    readonly name = input.required<VisualName>();

    /**
     * Visual size from `@koobiq/visuals/types`. The file exists only when `visualCatalog` lists this size for `name`.
     * Defaults to `192`.
     */
    readonly size = input<VisualSize, VisualSizeInput>(192, { transform: visualSizeAttribute });

    /** Text alternative of the picture. */
    readonly alt = input.required<string>();

    /** Color scheme of the file. Defaults to the current `KbqThemeService.colorScheme`. */
    readonly colorScheme = input<KbqThemeColorScheme | undefined>(undefined);

    /** URL prefix of the served visual files. Defaults to `KBQ_VISUAL_BASE_PATH`. */
    readonly basePath = input<string | undefined>(undefined);

    /** @docs-private */
    protected readonly source = computed(() => {
        const name = this.name();
        const size = this.size();

        if (!isVisualPair(name, size)) return null;

        return visualFile(
            name,
            size,
            this.colorScheme() ?? this.theme.colorScheme(),
            this.basePath() ?? this.configuredBasePath
        );
    });

    constructor() {
        if (!isDevMode()) return;

        effect(() => {
            const name = this.name();
            const size = this.size();

            if (isVisualPair(name, size)) return;

            const key = `${name}:${size}`;

            if (reportedPairs.has(key)) return;

            reportedPairs.add(key);
            // A missing catalog pair would otherwise request a file that does not exist.
            // eslint-disable-next-line no-console
            console.warn(`KbqVisual: "${name}" has no file at size ${size}.`);
        });
    }
}
