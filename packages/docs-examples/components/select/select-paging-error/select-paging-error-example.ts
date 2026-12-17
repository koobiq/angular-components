import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, type OnDestroy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    BehaviorSubject,
    catchError,
    exhaustMap,
    fromEvent,
    map,
    merge,
    type Observable,
    of,
    race,
    startWith,
    Subject,
    type Subscription,
    switchMap,
    tap,
    throwError,
    timer
} from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqHighlightBackgroundPipe, KbqVirtualOption } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqProgressSpinnerModule } from '@koobiq/components/progress-spinner';
import {
    delayBeforeDisplayingResultWithoutOptions,
    type KbqSelect,
    KbqSelectModule,
    minimumTimeToDisplayLoading
} from '@koobiq/components/select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

type Option = {
    id: number;
    label: string;
};

type PagedResult = {
    data: Option[];
    hasMore: boolean;
};

type SelectState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'empty' }
    | { status: 'error'; error: any }
    | { status: 'success'; data: Option[]; pageNotLoaded?: boolean; hasMore: boolean; loadingMore: boolean };

const PAGE_SIZE = 20;
const DELAY = 1000;

export class OptionsApiService {
    private readonly data = Array.from({ length: 100 }, (_, i) => ({ id: i, label: 'Option #' + i }));

    protected readonly t = injectTranslation(TRANSLATIONS);

    getOptions(
        search: string,
        page: number = 0,
        delay: number = DELAY,
        error: boolean = false,
        pageSize: number = PAGE_SIZE
    ): Observable<PagedResult> {
        if (error) {
            return timer(DELAY).pipe(switchMap(() => throwError(() => new Error('error'))));
        }

        const term = search.toLowerCase().trim();

        const filtered = !term ? this.data : this.data.filter((option) => option.label.toLowerCase().includes(term));

        const start = page * pageSize;
        const end = start + pageSize;
        const pageData = filtered.slice(start, end);
        const hasMore = end < filtered.length;

        return timer(delay).pipe(map(() => ({ data: pageData, hasMore })));
    }
}

export class SelectFacade {
    private readonly api = inject(OptionsApiService);

    private readonly search$ = new BehaviorSubject<string | null>(null);
    private accumulated: Option[] = [];
    private currentPage = 0;
    private currentHasMore = false;
    private isLoadingMore = false;

    readonly loadMore$ = new Subject<void>();
    readonly state$: Observable<SelectState> = this.search$.pipe(
        // for use in a real project
        // debounceTime(300),
        // distinctUntilChanged(),
        switchMap((search) => {
            if (search === null) {
                return of({ status: 'idle' } as SelectState);
            }

            this.accumulated = [];
            this.currentPage = 0;
            this.currentHasMore = false;
            this.isLoadingMore = false;

            const request$ = this.api.getOptions(search, 0, 0).pipe(
                map((result): SelectState => {
                    if (result.data.length === 0) {
                        return { status: 'empty' };
                    }

                    this.accumulated = result.data;
                    this.currentHasMore = result.hasMore;

                    return { status: 'success', data: this.accumulated, hasMore: result.hasMore, loadingMore: false };
                }),
                catchError((error: unknown) => of({ status: 'error', error } as SelectState))
            );

            const initialLoad$ = race(
                request$,
                timer(delayBeforeDisplayingResultWithoutOptions).pipe(
                    switchMap(() => {
                        return request$.pipe(
                            startWith({ status: 'loading' } as SelectState),
                            switchMap((state) => {
                                if (state.status === 'loading') {
                                    return of(state);
                                }

                                return timer(minimumTimeToDisplayLoading).pipe(map(() => state));
                            })
                        );
                    })
                )
            );

            const loadMore$ = this.loadMore$.pipe(
                exhaustMap(() => {
                    this.currentPage++;
                    this.isLoadingMore = true;

                    return this.api.getOptions(search, this.currentPage, DELAY, this.currentPage > 1).pipe(
                        map((result): SelectState => {
                            this.accumulated = [...this.accumulated, ...result.data];
                            this.currentHasMore = result.hasMore;
                            this.isLoadingMore = false;

                            return {
                                status: 'success',
                                data: this.accumulated,
                                hasMore: result.hasMore,
                                loadingMore: false
                            };
                        }),
                        catchError(() => {
                            this.currentPage--;
                            this.isLoadingMore = false;
                            this.currentHasMore = false;

                            return of({
                                status: 'success',
                                data: this.accumulated,
                                hasMore: this.currentHasMore,
                                loadingMore: this.isLoadingMore,
                                pageNotLoaded: true
                            } as SelectState);
                        }),
                        startWith({
                            status: 'success',
                            data: this.accumulated,
                            hasMore: true,
                            loadingMore: true
                        } as SelectState)
                    );
                })
            );

            return merge(
                initialLoad$.pipe(
                    tap((state) => {
                        if (state.status === 'success') {
                            this.accumulated = state.data;
                        }
                    })
                ),
                loadMore$
            );
        })
    );

    reset(): void {
        this.search$.next(null);
    }

    setSearch(value: string) {
        this.search$.next(value);
    }

    loadMore(): void {
        if (!this.currentHasMore || this.isLoadingMore) return;

        this.loadMore$.next();
    }
}

/**
 * @title Select paging error
 */
@Component({
    selector: 'select-paging-error-example',
    imports: [
        KbqSelectModule,
        KbqIconModule,
        KbqInputModule,
        ReactiveFormsModule,
        AsyncPipe,
        KbqHighlightBackgroundPipe,
        KbqButtonModule,
        KbqProgressSpinnerModule
    ],
    template: `
        <div class="kbq-layout-column kbq-layout-align-center-start kbq-layout-gap-l">
            <kbq-form-field>
                <kbq-select
                    #select
                    [compareWith]="compareWith"
                    [showPreselectedValues]="true"
                    [value]="selectedOption"
                    [virtualOptionFactory]="virtualOptionFactory"
                    (beforeOpened)="reloadOptions()"
                    (opened)="onSelectOpened(select)"
                    (closed)="onSelectClosed()"
                >
                    <kbq-form-field noBorders kbqSelectSearch>
                        <i kbq-icon="kbq-magnifying-glass_16" kbqPrefix></i>
                        <input kbqInput type="text" [formControl]="searchControl" />
                        <kbq-cleaner />
                    </kbq-form-field>

                    @if (facade.state$ | async; as state) {
                        @switch (state.status) {
                            @case ('loading') {
                                <kbq-select-loading />
                            }
                            @case ('empty') {
                                <div kbq-select-search-empty-result>{{ t().nothingFound }}</div>
                            }
                            @case ('error') {
                                <kbq-select-error>
                                    <span kbq-select-error-text>{{ t().loadFailedRecords }}</span>
                                    <button
                                        kbq-button
                                        type="button"
                                        kbqStyle="transparent"
                                        color="theme"
                                        (click)="reloadOptions()"
                                    >
                                        <i kbq-icon="kbq-arrow-rotate-left_16"></i>
                                        {{ t().tryAgain }}
                                    </button>
                                </kbq-select-error>
                            }
                            @case ('success') {
                                @for (option of state.data; track option.id) {
                                    <kbq-option [value]="option">
                                        <span
                                            [innerHTML]="option.label | kbqHighlightBackground: searchControl.value"
                                        ></span>
                                    </kbq-option>
                                }

                                @if (state.loadingMore) {
                                    <kbq-option [disabled]="true">
                                        <div class="kbq-layout-row kbq-layout-align-start-center">
                                            <kbq-progress-spinner mode="indeterminate" />
                                            <span class="kbq-layout-padding-left-s">{{ t().loading }}</span>
                                        </div>
                                    </kbq-option>
                                }

                                @if (state.pageNotLoaded) {
                                    <kbq-select-error paging>
                                        <span kbq-select-error-text>{{ t().loadFailedRecords }}</span>
                                        <div>
                                            <button
                                                kbq-button
                                                type="button"
                                                kbqStyle="transparent"
                                                color="theme"
                                                (click)="reloadOptions()"
                                            >
                                                <i kbq-icon="kbq-arrow-rotate-left_16"></i>
                                                {{ t().tryAgain }}
                                            </button>
                                        </div>
                                    </kbq-select-error>
                                }
                            }
                        }
                    }
                </kbq-select>
            </kbq-form-field>
        </div>
    `,
    styles: `
        .kbq-form-field {
            width: 320px;
        }
    `,
    providers: [SelectFacade, OptionsApiService],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-column kbq-layout-align-center-center'
    }
})
export class SelectPagingErrorExample implements OnDestroy {
    protected readonly facade = inject(SelectFacade);

    private scrollSub: Subscription | null = null;

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected selectedOption: Option = { id: 0, label: 'Option #0' };
    readonly searchControl = new FormControl('');

    constructor() {
        this.searchControl.valueChanges
            .pipe(takeUntilDestroyed())
            .subscribe((value) => this.facade.setSearch(value ?? ''));
    }

    ngOnDestroy() {
        this.scrollSub?.unsubscribe();
    }

    protected readonly compareWith = (a: Option | null, b: Option | null) => a?.id === b?.id;

    protected readonly virtualOptionFactory = (value: Option) => new KbqVirtualOption(value, false, value.label);

    protected onSelectOpened(select: KbqSelect) {
        const scrollContainer = select.optionsContainer()?.nativeElement;

        if (!scrollContainer) return;

        this.scrollSub = fromEvent(scrollContainer, 'scroll').subscribe(() => {
            const { scrollTop, scrollHeight, clientHeight } = scrollContainer;

            if (scrollTop + clientHeight >= scrollHeight - 30) {
                this.facade.loadMore();
            }
        });
    }

    protected onSelectClosed() {
        this.scrollSub?.unsubscribe();
        this.scrollSub = null;
        this.facade.reset();
    }

    // in beforeOpened used as an example to show loading every time the select is opened
    protected reloadOptions() {
        this.searchControl.setValue('');
    }
}
