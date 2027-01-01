import { HttpClient } from '@angular/common/http';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    type ElementRef,
    inject,
    Injector,
    viewChild
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqDivider } from '@koobiq/components/divider';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqLinkModule } from '@koobiq/components/link';
import { KbqTitleDirective } from '@koobiq/components/title';
import { docsNextGetSection } from '../data/sections';
import { docsNextIsPlainClick } from '../services/plain-click';
import { DocsNextSiteState } from '../services/site-state';
import { DocsNextPageLayout } from '../ui/page-layout';
import { DOCS_NEXT_ICON_STATUS_COLORS, type DocsNextIcon, DocsNextIconDialog } from './icon-dialog';

@Component({
    selector: 'docs-next-icons-page',
    imports: [
        DocsNextPageLayout,
        DocsNextIconDialog,
        KbqButtonToggleModule,
        KbqDivider,
        KbqFormFieldModule,
        KbqInputModule,
        KbqLinkModule,
        KbqIconModule,
        KbqTitleDirective,
        FormsModule,
        RouterLink
    ],
    templateUrl: './icons.html',
    styleUrl: './icons.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextIconsPage {
    private readonly injector = inject(Injector);
    protected readonly state = inject(DocsNextSiteState);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);

    private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('searchInput');

    private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

    protected readonly statusColors = DOCS_NEXT_ICON_STATUS_COLORS;
    protected readonly section = docsNextGetSection('icons')!;
    protected readonly query = computed(() => this.params().get('s') ?? '');
    protected readonly icons = toSignal(
        inject(HttpClient)
            .get<DocsNextIcon[]>('/content/icons.json')
            .pipe(catchError(() => of(null)))
    );
    protected readonly sizes = computed(() => [...new Set(this.icons()?.map((icon) => icon.size))]);
    protected readonly size = computed(() => {
        const size = Number(this.params().get('size'));

        return this.sizes().includes(size) ? size : 0;
    });
    protected readonly iconLink = computed(() => {
        const search = this.query() ? `s=${encodeURIComponent(this.query())}&` : '';
        const size = this.size() ? `size=${this.size()}&` : '';

        return `${this.state.link('icons')}?${search}${size}id=`;
    });
    protected readonly selected = computed(() => {
        const params = this.params();
        const id = (params.get('id') ?? params.get('icon'))?.replace(/^kbq-/, '');

        return id ? this.icons()?.find((icon) => icon.id === id) : undefined;
    });
    protected readonly variants = computed(() => {
        const icon = this.selected();
        const name = icon?.replacement?.replace(/_\d+$/, '') ?? icon?.name;

        return (
            this.icons()?.filter((item) => !item.replacement && item.name === name && item.size !== icon?.size) ?? []
        );
    });
    protected readonly groups = computed(() => {
        const words = this.query()
            .trim()
            .toLowerCase()
            .replace(/^(kbq-|u\+)/, '')
            .split(/\s+/);
        const groups = new Map<number, DocsNextIcon[]>();

        for (const icon of this.icons() ?? []) {
            if (this.size() && icon.size !== this.size()) continue;

            const terms = [icon.id, icon.description, icon.codepoint, ...icon.tags].join(' ').toLowerCase();

            if (!words.every((word) => terms.includes(word))) continue;

            const group = groups.get(icon.size) ?? [];

            group.push(icon);
            groups.set(icon.size, group);
        }

        return [...groups].map(([size, icons]) => ({ size, icons }));
    });

    protected select(id: string | null, event?: MouseEvent): void {
        if (event && !docsNextIsPlainClick(event)) return;

        event?.preventDefault();
        this.navigate({ id, icon: null });
    }

    protected filter(query: string, size: number): void {
        this.navigate({ s: query || null, size: size || null, id: null, icon: null });
    }

    private navigate(queryParams: Record<string, string | number | null>): void {
        void this.router.navigate([], {
            relativeTo: this.route,
            queryParams,
            queryParamsHandling: 'merge',
            replaceUrl: true,
            scroll: 'manual'
        });
    }

    protected searchTag(tag: string): void {
        this.filter(tag, 0);
        // The modal restores focus to its opener after emitting afterClose.
        afterNextRender(
            () => {
                this.input().nativeElement.focus({ preventScroll: true });
                this.input().nativeElement.scrollIntoView({ block: 'center' });
            },
            { injector: this.injector }
        );
    }
}
