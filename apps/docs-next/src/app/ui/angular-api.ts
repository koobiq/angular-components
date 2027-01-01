import { DOCUMENT } from '@angular/common';
import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    effect,
    ElementRef,
    inject,
    input,
    viewChild
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { startWith, switchMap } from 'rxjs';
import { DOCS_API_OUTLINE, DocsApiPage } from '../../../../docs/src/app/components/api-page/api-page';
import { DocsLocaleService } from '../../../../docs/src/app/services/locale';
import { DocsNextContent } from '../services/content';
import { DocsNextLoading } from '../services/loading';
import { DocsNextPageOutline } from '../services/page-outline';
import { DocsNextSiteState } from '../services/site-state';
import { DocsNextContentSkeleton } from './content-skeleton';
import { DocsNextNotice } from './notice';

@Component({
    selector: 'docs-next-angular-api',
    imports: [DocsApiPage, DocsNextContentSkeleton, DocsNextNotice],
    template: `
        @if (api(); as entryPoint) {
            <docs-api-page
                class="docs-next-prose"
                cards
                [firstHeadingLevel]="2"
                [entryPoint]="entryPoint"
                [selectedMember]="query().get('member')"
            />
        } @else if (api() === undefined) {
            <docs-next-content-skeleton />
        } @else {
            <docs-next-notice [text]="state.t('loadFailed')" />
        }
    `,
    providers: [{ provide: DOCS_API_OUTLINE, useExisting: DocsNextPageOutline }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextAngularApi {
    private readonly content = inject(DocsNextContent);
    private readonly loading = inject(DocsNextLoading);
    private readonly route = inject(ActivatedRoute);
    protected readonly state = inject(DocsNextSiteState);

    readonly pageId = input.required<string>();

    private readonly skeleton = viewChild(DocsNextContentSkeleton, { read: ElementRef<HTMLElement> });

    protected readonly query = toSignal(this.route.queryParamMap, { requireSync: true });
    protected readonly api = toSignal(
        toObservable(this.pageId).pipe(
            switchMap((id) => this.loading.track(this.content.loadApi(id), this.skeleton).pipe(startWith(undefined)))
        )
    );

    constructor() {
        const locale = inject(DocsLocaleService);
        const document = inject(DOCUMENT);
        const router = inject(Router);
        const fragment = toSignal(this.route.fragment, { requireSync: true });

        effect(() => locale.syncLocaleFromURL(this.state.link()));

        // Router scrolling can run before the requested API entry has arrived.
        afterRenderEffect(() => {
            const id = this.query().get('member') ?? fragment();

            if (this.api() && id && router.lastSuccessfulNavigation()?.extras.scroll !== 'manual') {
                document.getElementById(id)?.scrollIntoView();
            }
        });
    }
}
