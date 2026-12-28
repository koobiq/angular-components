import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { startWith, switchMap } from 'rxjs';
import { DocsNextContent } from '../services/content';
import { DocsNextLoading } from '../services/loading';
import { DocsNextSiteState } from '../services/site-state';
import { DocsNextContentBlocks } from './content-blocks';
import { DocsNextContentSkeleton } from './content-skeleton';
import { DocsNextNotice } from './notice';

@Component({
    selector: 'docs-next-examples',
    imports: [DocsNextContentBlocks, DocsNextContentSkeleton, DocsNextNotice],
    template: `
        @if (article(); as blocks) {
            <docs-next-content-blocks [blocks]="blocks" />
        } @else if (article() === undefined) {
            <docs-next-content-skeleton />
        } @else {
            <docs-next-notice [text]="state.t('loadFailed')" />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextExamples {
    private readonly content = inject(DocsNextContent);
    private readonly loading = inject(DocsNextLoading);
    protected readonly state = inject(DocsNextSiteState);

    readonly pageId = input.required<string>();

    private readonly skeleton = viewChild(DocsNextContentSkeleton, { read: ElementRef<HTMLElement> });
    protected readonly article = toSignal(
        toObservable(computed(() => ({ id: this.pageId(), locale: this.state.locale() }))).pipe(
            switchMap(({ id, locale }) =>
                this.loading.track(this.content.load('examples', id, locale), this.skeleton).pipe(startWith(undefined))
            )
        )
    );
}
