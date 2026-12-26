import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, startWith, switchMap } from 'rxjs';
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
        <docs-next-page-layout [wide]="sectionId() === 'templates'">
            @if (state.notice(); as notice) {
                <docs-next-notice [text]="notice" />
            }

            @if (page(); as page) {
                <div #source>
                    <docs-next-page-header
                        [lead]="article().lead"
                        [source]="source"
                        [title]="page.title[state.locale()]"
                        [withTabs]="hasApi() || hasExamples()"
                    >
                        @if (hasApi() || hasExamples()) {
                            <nav kbqTabNavBar class="docs-next-page-tabs" underlined>
                                <a
                                    kbqTabLink
                                    [active]="!apiTab && !examplesTab"
                                    [routerLink]="state.link(sectionId(), page.id)"
                                >
                                    {{ state.t('overview') }}
                                </a>
                                @if (hasApi()) {
                                    <a
                                        kbqTabLink
                                        [active]="apiTab"
                                        [routerLink]="state.link(sectionId(), page.id, 'api')"
                                    >
                                        {{ state.t('api') }}
                                    </a>
                                }
                                @if (hasExamples()) {
                                    <a
                                        kbqTabLink
                                        [active]="examplesTab"
                                        [routerLink]="state.link(sectionId(), page.id, 'examples')"
                                    >
                                        {{ state.t('examples') }}
                                    </a>
                                }
                            </nav>
                        }
                    </docs-next-page-header>

                    @if (onlyFor(); as framework) {
                        <docs-next-notice [text]="state.t('onlyFor', { framework })" />
                    } @else if (hasExamples() && examplesTab) {
                        <docs-next-examples [pageId]="page.id" />
                    } @else if (hasApi() && apiTab) {
                        <docs-next-angular-api [pageId]="page.id" />
                    } @else if (article().blocks.length) {
                        <docs-next-content-blocks [blocks]="article().blocks" />
                    } @else {
                        <docs-next-content-skeleton />
                    }
                </div>
            } @else {
                <h1 class="docs-next-h1">{{ state.t('notFound') }}</h1>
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

        return page?.framework && !docsNextIsAvailable(page, this.state.framework())
            ? docsNextFrameworkTitle(page.framework)
            : null;
    });

    private readonly blocks = toSignal(
        toObservable(computed(() => ({ id: this.page()?.id, locale: this.state.locale() }))).pipe(
            switchMap(({ id, locale }) =>
                this.loading.track(this.content.load('pages', id ?? '', locale)).pipe(
                    map((blocks) => blocks ?? docsNextPlaceholderArticle(locale, false)),
                    startWith([])
                )
            )
        ),
        { initialValue: [] }
    );

    protected readonly article = computed(() => docsNextSplitLead(this.blocks()));
}
