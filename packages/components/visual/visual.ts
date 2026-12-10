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
import { type KbqVisualName, kbqVisualSizeByName } from '@koobiq/visuals/types';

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

const reportedNames = new Set<string>();
let reportedMissingBasePath = false;

const isCatalogName = (name: string): name is KbqVisualName => Object.hasOwn(kbqVisualSizeByName, name);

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
 * ```html
 * <kbq-visual name="empty_192" alt="No groups" />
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
    private readonly configuredBasePath = inject(KBQ_VISUAL_BASE_PATH, { optional: true });

    /** Visual Name from `@koobiq/visuals/types`. */
    readonly name = input.required<KbqVisualName>();

    /** Text alternative of the picture. */
    readonly alt = input.required<string>();

    /** Color scheme of the file. Defaults to the current `KbqThemeService.colorScheme`. */
    readonly colorScheme = input<KbqThemeColorScheme | undefined>(undefined);

    /** URL prefix of the served visual files. Defaults to `KBQ_VISUAL_BASE_PATH`. */
    readonly basePath = input<string | undefined>(undefined);

    /** @docs-private */
    protected readonly source = computed(() => {
        const name = this.name();
        const basePath = this.basePath() ?? this.configuredBasePath ?? undefined;

        if (!basePath || !isCatalogName(name)) return null;

        return visualFile(name, this.colorScheme() ?? this.theme.colorScheme(), basePath);
    });

    constructor() {
        if (!isDevMode()) return;

        effect(() => {
            const name = this.name();
            const basePath = this.basePath() ?? this.configuredBasePath ?? undefined;

            if (!basePath && !reportedMissingBasePath) {
                reportedMissingBasePath = true;
                // eslint-disable-next-line no-console
                console.warn('KbqVisual: provide kbqVisualProvider or set basePath.');
            }

            if (isCatalogName(name) || reportedNames.has(name)) return;

            reportedNames.add(name);
            // eslint-disable-next-line no-console
            console.warn(`KbqVisual: "${name}" is not in the catalog.`);
        });
    }
}
