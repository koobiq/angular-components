import { HttpClient } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    type ElementRef,
    inject,
    signal,
    viewChild
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqLinkModule } from '@koobiq/components/link';
import { docsNextGetSection } from '../data/sections';
import { DocsNextSiteState } from '../services/site-state';
import { DocsNextPageLayout } from '../ui/page-layout';
import { type DocsNextIcon, DocsNextIconDialog } from './icon-dialog';

@Component({
    selector: 'docs-next-icons-page',
    imports: [
        DocsNextPageLayout,
        DocsNextIconDialog,
        KbqFormFieldModule,
        KbqInputModule,
        KbqLinkModule,
        KbqIconModule,
        ReactiveFormsModule,
        RouterLink
    ],
    templateUrl: './icons.html',
    styleUrl: './icons.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DocsNextIconsPage {
    protected readonly state = inject(DocsNextSiteState);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);

    private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('searchInput');

    private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

    protected readonly section = docsNextGetSection('icons')!;
    protected readonly search = new FormControl(this.route.snapshot.queryParamMap.get('s') ?? '', {
        nonNullable: true
    });
    private readonly query = toSignal(this.search.valueChanges, { initialValue: this.search.value });

    protected readonly size = signal<number | null>(null);
    protected readonly icons = toSignal(
        inject(HttpClient)
            .get<DocsNextIcon[]>('/content/icons.json')
            .pipe(catchError(() => of(null)))
    );
    protected readonly sizes = computed(() => [...new Set(this.icons()?.map((icon) => icon.size))]);
    protected readonly selected = computed(() => {
        const id = this.params().get('icon');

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

    protected select(icon: string | null): void {
        void this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { icon },
            queryParamsHandling: 'merge',
            replaceUrl: true,
            scroll: 'manual'
        });
    }

    protected searchTag(tag: string): void {
        this.size.set(null);
        this.search.setValue(tag);
        this.input().nativeElement.focus();
        this.input().nativeElement.scrollIntoView({ block: 'center' });
    }
}
