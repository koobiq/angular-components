import { inject } from '@angular/core';
import { type CanActivateFn, Router, type Routes, type UrlSegment } from '@angular/router';
import { DOCS_NEXT_COMPONENT_TABS } from './data/components';
import { DOCS_NEXT_EXAMPLES } from './data/examples';
import { docsNextIsFramework, docsNextIsLocale } from './data/site';
import { docsNextStoredFramework, docsNextStoredLocale } from './services/site-state';
import { docsNextLazy } from './services/slow-network';

const isSiteContext = (segments: UrlSegment[]): boolean =>
    docsNextIsLocale(segments[0]?.path) && docsNextIsFramework(segments[1]?.path);

/** Only the tabs of a component page match; any other tab redirects to the overview below. */
const canMatchComponentTab = (segments: UrlSegment[]): boolean =>
    DOCS_NEXT_COMPONENT_TABS.some((tab) => tab === segments[2]?.path);

const checkExamples: CanActivateFn = ({ paramMap, data }) => {
    if (paramMap.get('tab') !== 'examples' && !data['examples']) return true;

    const component = paramMap.get('id');
    const page = component ?? paramMap.get('page');
    const framework = paramMap.get('framework');

    if (framework === 'angular' && page && DOCS_NEXT_EXAMPLES.has(page)) return true;

    const base = ['/', paramMap.get('locale'), framework];

    return inject(Router).createUrlTree(
        component ? [...base, 'components', component, 'overview'] : [...base, paramMap.get('section'), page]
    );
};

export const DOCS_NEXT_ROUTES: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: () => `/${docsNextStoredLocale()}/${docsNextStoredFramework()}`
    },
    {
        // The framework is always in the address, the default one included (spec/context/framework.md).
        path: ':locale/:framework',
        canMatch: [(_route: unknown, segments: UrlSegment[]) => isSiteContext(segments)],
        loadComponent: docsNextLazy(() => import('./layout/shell').then((m) => m.DocsNextShell)),
        children: [
            { path: '', loadComponent: docsNextLazy(() => import('./pages/home').then((m) => m.DocsNextHomePage)) },
            {
                path: 'components',
                loadComponent: docsNextLazy(() =>
                    import('./pages/components-grid').then((m) => m.DocsNextComponentsGridPage)
                )
            },
            { path: 'components/:id', redirectTo: 'components/:id/overview' },
            {
                path: 'components/:id/:tab',
                canMatch: [(_route: unknown, segments: UrlSegment[]) => canMatchComponentTab(segments)],
                canActivate: [checkExamples],
                loadComponent: docsNextLazy(() => import('./pages/component-page').then((m) => m.DocsNextComponentPage))
            },
            { path: 'components/:id/:tab', redirectTo: 'components/:id/overview' },
            {
                path: 'icons',
                loadComponent: docsNextLazy(() => import('./pages/icons').then((m) => m.DocsNextIconsPage))
            },
            {
                path: ':section',
                loadComponent: docsNextLazy(() =>
                    import('./pages/section-redirect').then((m) => m.DocsNextSectionRedirect)
                )
            },
            {
                path: ':section/:page/examples',
                data: { examples: true },
                canActivate: [checkExamples],
                loadComponent: docsNextLazy(() => import('./pages/article-page').then((m) => m.DocsNextArticlePage))
            },
            {
                path: 'development/:page/api',
                data: { api: true },
                loadComponent: docsNextLazy(() => import('./pages/article-page').then((m) => m.DocsNextArticlePage))
            },
            {
                path: ':section/:page',
                loadComponent: docsNextLazy(() => import('./pages/article-page').then((m) => m.DocsNextArticlePage))
            }
        ]
    },
    { path: '**', redirectTo: '' }
];
