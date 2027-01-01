import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { map, of, startWith, switchMap } from 'rxjs';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { DOCS_NEXT_COMPONENT_TABS, DOCS_NEXT_COMPONENTS, docsNextComponentGithubUrl } from '../data/components';
import { DOCS_NEXT_EXAMPLES } from '../data/examples';
import { docsNextFrameworkTitle } from '../data/site';
import { DocsNextContent } from '../services/content';
import { DocsNextLoading } from '../services/loading';
import { DocsNextSiteState } from '../services/site-state';
import { DocsNextAngularApi } from '../ui/angular-api';
import { DocsNextApiPreview } from '../ui/api-preview';
import { DocsNextContentBlocks } from '../ui/content-blocks';
import { DocsNextContentSkeleton } from '../ui/content-skeleton';
import { DocsNextExamples } from '../ui/examples';
import { DocsNextNotice } from '../ui/notice';
import { DocsNextPageHeader } from '../ui/page-header';
import { DocsNextPageLayout } from '../ui/page-layout';
import { docsNextPlaceholderArticle, docsNextSplitLead } from '../ui/placeholder';
import { DocsNextStub } from '../ui/stub';

const TABS = DOCS_NEXT_COMPONENT_TABS;

/**
 * Page of a component: title, description, the subsections "Overview", "Content", "API" and "Examples" in one row
 * with the page actions (spec/components/component-page.md). A component missing in the selected framework shows the "coming
 * soon" stub on the same address.
 */
@Component({
    selector: 'docs-next-component-page',
    imports: [
        RouterLink,
        RouterLinkActive,
        KbqTabsModule,
        DocsNextApiPreview,
        DocsNextAngularApi,
        DocsNextContentBlocks,
        DocsNextContentSkeleton,
        DocsNextExamples,
        DocsNextNotice,
        DocsNextPageHeader,
        DocsNextPageLayout,
        DocsNextStub
    ],
    templateUrl: './component-page.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextComponentPage {
    protected readonly state = inject(DocsNextSiteState);
    private readonly content = inject(DocsNextContent);
    private readonly loading = inject(DocsNextLoading);

    private readonly skeleton = viewChild(DocsNextContentSkeleton, { read: ElementRef<HTMLElement> });

    private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });

    protected readonly component = computed(() =>
        DOCS_NEXT_COMPONENTS.find(({ id }) => id === this.params().get('id'))
    );
    protected readonly tabs = computed(() => {
        const angular = this.state.framework() === 'angular';

        return TABS.filter((tab) => {
            if (tab === 'api') return !angular || this.component()?.angularApi !== false;
            if (tab === 'examples') return angular && DOCS_NEXT_EXAMPLES.has(this.component()?.id ?? '');

            return true;
        });
    });
    protected readonly tab = computed(() => this.params().get('tab') ?? 'overview');
    protected readonly available = computed(() => !!this.component()?.[this.state.framework()]);
    protected readonly githubUrl = computed(() => {
        const component = this.component();

        return component && docsNextComponentGithubUrl(component, this.state.framework());
    });

    /** The framework the component exists for, named on the stub. */
    protected readonly otherFramework = computed(() =>
        docsNextFrameworkTitle(this.state.framework() === 'angular' ? 'react' : 'angular')
    );

    private readonly blocks = toSignal(
        toObservable(computed(() => ({ component: this.component(), locale: this.state.locale() }))).pipe(
            switchMap(({ component, locale }) =>
                component?.angular
                    ? this.loading
                          .track(this.content.load('components', component.id, locale), this.skeleton)
                          .pipe(startWith(undefined))
                    : of(null)
            ),
            map((blocks) =>
                blocks === null && this.state.framework() === 'react'
                    ? docsNextPlaceholderArticle(this.state.locale(), true)
                    : blocks
            )
        )
    );

    protected readonly loaded = computed(() => this.blocks() !== undefined);
    protected readonly failed = computed(() => this.blocks() === null);
    protected readonly article = computed(() => docsNextSplitLead(this.blocks() ?? []));

    /** React reads the shared Angular text until it has its own (spec/components/subsection-overview.md). */
    protected readonly sharedText = computed(
        () => this.state.framework() === 'react' && !!this.component()?.angular && this.blocks() !== null
    );
    protected readonly stubText = computed(() =>
        this.state.t('stubText', {
            name: this.component()?.title ?? '',
            framework: docsNextFrameworkTitle(this.state.framework()),
            other: this.otherFramework()
        })
    );

    protected tabTitle(tab: (typeof TABS)[number]): string {
        return this.state.t(tab);
    }
}
