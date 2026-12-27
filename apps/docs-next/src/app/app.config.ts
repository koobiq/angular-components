import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, importProvidersFrom, provideZonelessChangeDetection } from '@angular/core';
import {
    PreloadAllModules,
    provideRouter,
    withInMemoryScrolling,
    withPreloading,
    withRouterConfig
} from '@angular/router';
import { LuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { kbqCodeBlockHighlightJsConfigProvider } from '@koobiq/components/code-block';
import {
    KbqFormattersModule,
    kbqLocaleServiceLangAttrNameProvider,
    kbqLocaleServiceProvider,
    kbqThemeProvider
} from '@koobiq/components/core';
import { kbqIconsResolverProvider } from '@koobiq/components/icon';
import { DOCS_HIGHLIGHT_JS_LANGUAGES } from '../../../docs/src/app/constants/highlight-js';
import { DOCS_NEXT_ROUTES } from './routes';
import { DocsNextOverlayContainer } from './services/overlay-container';
import { docsNextSlowNetworkInterceptor } from './services/slow-network';

export const docsNextAppConfig: ApplicationConfig = {
    providers: [
        provideZonelessChangeDetection(),
        kbqLocaleServiceProvider(),
        kbqCodeBlockHighlightJsConfigProvider({ languages: DOCS_HIGHLIGHT_JS_LANGUAGES }),
        kbqLocaleServiceLangAttrNameProvider('examples-lang'),
        kbqIconsResolverProvider((name) => `/assets/SVGIcons/${name.replace(/^kbq-/, '')}.svg`),
        importProvidersFrom(LuxonDateModule, KbqFormattersModule),
        kbqThemeProvider({ storageKey: 'docs-next-theme' }),
        provideHttpClient(withFetch(), withInterceptors([docsNextSlowNetworkInterceptor])),
        { provide: OverlayContainer, useClass: DocsNextOverlayContainer },
        provideRouter(
            DOCS_NEXT_ROUTES,
            withRouterConfig({ paramsInheritanceStrategy: 'always' }),
            // The chunks of the pages come in the background once the first one is shown.
            withPreloading(PreloadAllModules),
            withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })
        )
    ]
};
