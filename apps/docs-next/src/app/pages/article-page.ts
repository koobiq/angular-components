import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, of, startWith, switchMap } from 'rxjs';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { DOCS_NEXT_EXAMPLES } from '../data/examples';
import {
    DOCS_NEXT_GUIDE_API,
    docsNextGetSection,
    docsNextGetSectionPages,
    docsNextIsAvailable
} from '../data/sections';
import { docsNextFrameworkTitle } from '../data/site';
import { DocsNextContent } from '../services/content';
import { DocsNextLoading } from '../services/loading';
import { DocsNextSiteState } from '../services/site-state';
import { DocsNextAngularApi } from '../ui/angular-api';
import { DocsNextContentBlocks } from '../ui/content-blocks';
import { DocsNextContentSkeleton } from '../ui/content-skeleton';
import { DocsNextExamples } from '../ui/examples';
import { DocsNextNotice } from '../ui/notice';
import { DocsNextPageHeader } from '../ui/page-header';
import { DocsNextPageLayout } from '../ui/page-layout';
import { docsNextPlaceholderArticle, docsNextSplitLead } from '../ui/placeholder';

/** A text page of a section: Development, Design, Patterns, Templates. */
@Component({
    selector: 'docs-next-article-page',
    imports: [
        RouterLink,
        KbqTabsModule,
        DocsNextAngularApi,
        DocsNextContentBlocks,
        DocsNextContentSkeleton,
        DocsNextExamples,
        DocsNextNotice,
        DocsNextPageHeader,
        DocsNextPageLayout
    ],
    template: `
        <docs-next-page-layout [wide]="sectionId() === 'templates'" [withActions]="!onlyFor()" [withToc]="!onlyFor()">
            @if (state.notice(); as notice) {
                <docs-next-notice [text]="notice" />
            }

            @let item = page();
            @if (!item) {
                <h1 class="docs-next-h1">{{ state.t('notFound') }}</h1>
            } @else if (onlyFor(); as framework) {
                <div class="kbq-markdown kbq-markdown_size_big">
                    <h1 class="kbq-markdown__h1">{{ item.title[state.locale()] }}</h1>
                    <docs-next-notice [text]="state.t('onlyFor', { framework })" />
                </div>
            } @else {
                <div>
                    <docs-next-page-header
                        [lead]="article().lead"
                        [title]="item.title[state.locale()]"
                        [withTabs]="hasApi() || hasExamples()"
                    >
                        @if (hasApi() || hasExamples()) {
                            <nav kbqTabNavBar class="docs-next-page-tabs" underlined>
                                <a
                                    kbqTabLink
                                    [active]="!apiTab && !examplesTab"
                                    [routerLink]="state.link(sectionId(), item.id)"
                                >
                                    {{ state.t('overview') }}
                                </a>
                                @if (hasApi()) {
                                    <a
                                        kbqTabLink
                                        [active]="apiTab"
                                        [routerLink]="state.link(sectionId(), item.id, 'api')"
                                    >
                                        {{ state.t('api') }}
                                    </a>
                                }
                                @if (hasExamples()) {
                                    <a
                                        kbqTabLink
                                        [active]="examplesTab"
                                        [routerLink]="state.link(sectionId(), item.id, 'examples')"
                                    >
                                        {{ state.t('examples') }}
                                    </a>
                                }
                            </nav>
                        }
                    </docs-next-page-header>

                    @if (hasExamples() && examplesTab) {
                        <docs-next-examples [pageId]="item.id" />
                    } @else if (hasApi() && apiTab) {
                        <docs-next-angular-api [pageId]="item.id" />
                    } @else if (article().blocks.length) {
                        <docs-next-content-blocks [blocks]="article().blocks" />
                    } @else {
                        <docs-next-content-skeleton />
                    }
                </div>
            }
        </docs-next-page-layout>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextArticlePage {
    protected readonly state = inject(DocsNextSiteState);
    private readonly content = inject(DocsNextContent);
    private readonly loading = inject(DocsNextLoading);
    private readonly route = inject(ActivatedRoute);

    private readonly skeleton = viewChild(DocsNextContentSkeleton, { read: ElementRef<HTMLElement> });

    private readonly params = toSignal(this.route.paramMap, { requireSync: true });

    protected readonly apiTab = this.route.snapshot.data['api'] === true;
    protected readonly examplesTab = this.route.snapshot.data['examples'] === true;
    protected readonly sectionId = computed(() => this.params().get('section') ?? 'development');
    protected readonly page = computed(() => {
        const section = docsNextGetSection(this.sectionId());

        return section && docsNextGetSectionPages(section).find(({ id }) => id === this.params().get('page'));
    });
    protected readonly hasExamples = computed(
        () => this.state.framework() === 'angular' && DOCS_NEXT_EXAMPLES.has(this.page()?.id ?? '')
    );
    protected readonly hasApi = computed(
        () => this.state.framework() === 'angular' && !!DOCS_NEXT_GUIDE_API[this.page()?.id ?? '']
    );

    /** A page opened directly from the other framework explains that it is not there (spec/context/stub-page.md). */
    protected readonly onlyFor = computed(() => {
        const page = this.page();

        // The current guide sources contain only the Angular version of framework-specific articles.
        if (page?.dependent && this.state.framework() === 'react') return docsNextFrameworkTitle('angular');

        return page?.framework && !docsNextIsAvailable(page, this.state.framework())
            ? docsNextFrameworkTitle(page.framework)
            : null;
    });

    private readonly blocks = toSignal(
        toObservable(
            computed(() => ({ id: this.onlyFor() ? undefined : this.page()?.id, locale: this.state.locale() }))
        ).pipe(
            switchMap(({ id, locale }) =>
                !id
                    ? of([])
                    : this.loading.track(this.content.load('pages', id, locale), this.skeleton).pipe(
                          map((blocks) => blocks ?? docsNextPlaceholderArticle(locale, false)),
                          startWith([])
                      )
            )
        ),
        { initialValue: [] }
    );

    protected readonly article = computed(() => docsNextSplitLead(this.blocks()));
}
