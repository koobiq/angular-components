import { DOCUMENT } from '@angular/common';
import { afterRenderEffect, Directive, ElementRef, inject, input } from '@angular/core';
import type { SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { KBQ_WINDOW } from '@koobiq/components/core';
import { DOCS_NEXT_COMPONENTS } from '../data/components';
import { DocsNextPageOutline } from '../services/page-outline';
import { docsNextIsPlainClick } from '../services/plain-click';
import { DocsNextSiteState } from '../services/site-state';

/** Resolve links in the shared MDX of the lead and body for the current article and framework. */
@Directive({
    selector: '[docsNextArticleHtml]',
    host: { '[innerHTML]': 'docsNextArticleHtml()', '(click)': 'onClick($event)' }
})
export class DocsNextArticleHtml {
    private readonly outline = inject(DocsNextPageOutline);
    private readonly document = inject(DOCUMENT);

    readonly docsNextArticleHtml = input.required<string | SafeHtml>();

    constructor() {
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const state = inject(DocsNextSiteState);
        const router = inject(Router);
        const window = inject(KBQ_WINDOW);

        afterRenderEffect(() => {
            this.docsNextArticleHtml();
            router.lastSuccessfulNavigation();

            const framework = state.framework();

            // The same HTML can stay mounted when only the framework changes.
            for (const link of host.querySelectorAll<HTMLAnchorElement>('a[href^="/"][href*="/components/"]')) {
                const match = /^\/(ru|en)\/(angular|react)\/components\/([^/]+)\/overview$/.exec(link.pathname);

                if (!match || match[2] === framework) continue;

                const [, locale, , id] = match;

                if (DOCS_NEXT_COMPONENTS.some((item) => item.id === id && item[framework])) {
                    link.setAttribute(
                        'href',
                        `/${locale}/${framework}/components/${id}/overview${link.search}${link.hash}`
                    );
                }
            }

            // A bare fragment resolves against <base href="/">, so keep the page path and query in the link.

            for (const link of host.querySelectorAll<HTMLAnchorElement>('a[href^="#"], a[data-article-fragment]')) {
                link.setAttribute('data-article-fragment', '');
                link.href = new URL(link.hash, window.location.href).href;
            }
        });
    }

    protected onClick(event: MouseEvent): void {
        if (!docsNextIsPlainClick(event)) return;

        const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-article-fragment]');

        if (!link) return;

        const id = decodeURIComponent(link.hash.slice(1));

        if (!this.document.getElementById(id)) return;

        event.preventDefault();
        this.outline.scrollTo(id);
    }
}
