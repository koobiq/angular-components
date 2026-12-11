import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import {
    BehaviorSubject,
    catchError,
    map,
    type Observable,
    of,
    race,
    startWith,
    switchMap,
    throwError,
    timer
} from 'rxjs';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqButtonToggleModule } from '@koobiq/components/button-toggle';
import { KbqHighlightBackgroundPipe, KbqVirtualOption } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import {
    delayBeforeDisplayingResultWithoutOptions,
    KbqSelectModule,
    minimumTimeToDisplayLoading
} from '@koobiq/components/select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

type Option = {
    id: number;
    label: string;
};

export class OptionsApiService {
    private delay: number = 100;
    private readonly data = Array.from({ length: 10 }, (_, i) => ({ id: i, label: 'Option #' + i }));

    protected readonly t = injectTranslation(TRANSLATIONS);

    setDelay(delay: number) {
        this.delay = delay;
    }

    getOptions(search: string): Observable<Option[]> {
        if (search === 'error') {
            return throwError(() => new Error('error'));
        }

        const term = search.toLowerCase().trim();

        const filtered = !term ? this.data : this.data.filter((option) => option.label.toLowerCase().includes(term));

        return timer(this.delay).pipe(map(() => filtered));
    }
}

export class SelectFacade {
    private readonly api = inject(OptionsApiService);

    private readonly search$ = new BehaviorSubject<string | null>(null);

    protected readonly t = injectTranslation(TRANSLATIONS);
    readonly state$ = this.search$.pipe(
        // for use in a real project
        // debounceTime(300),
        // distinctUntilChanged(),
        switchMap((search) => {
            if (search === null) {
                return of({ status: 'idle' } as const);
            }

            const request$ = this.api.getOptions(search).pipe(
                map((data) =>
                    data.length === 0 ? ({ status: 'empty' } as const) : ({ status: 'success', data } as const)
                ),
                catchError((error: unknown) => of({ status: 'error', error } as const))
            );

            return race(
                request$,
                timer(delayBeforeDisplayingResultWithoutOptions).pipe(
                    switchMap(() => {
                        return request$.pipe(
                            startWith({ status: 'loading' } as const),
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
        }),
        startWith({ status: 'error', error: { message: 'error message' } } as const)
    );

    reset(): void {
        this.search$.next(null);
    }

    setSearch(value: string) {
        this.search$.next(value);
    }

    setDelay(delay: number) {
        this.api.setDelay(delay);
    }
}

/**
 * @title Select loading
 */
@Component({
    selector: 'select-loading-example',
    imports: [
        KbqSelectModule,
        KbqButtonToggleModule,
        FormsModule,
        KbqIconModule,
        KbqInputModule,
        ReactiveFormsModule,
        AsyncPipe,
        KbqHighlightBackgroundPipe,
        KbqButtonModule
    ],
    template: `
        <div class="kbq-layout-column kbq-layout-align-center-start kbq-layout-gap-l">
            <div class="kbq-layout-column kbq-layout-gap-xs">
                Option Loading Time
                <kbq-button-toggle-group [ngModel]="100" (ngModelChange)="facade.setDelay($event)">
                    <kbq-button-toggle [value]="100">100 ms</kbq-button-toggle>
                    <kbq-button-toggle [value]="250">250 ms</kbq-button-toggle>
                    <kbq-button-toggle [value]="500">500 ms</kbq-button-toggle>
                    <kbq-button-toggle [value]="3000">3000 ms</kbq-button-toggle>
                </kbq-button-toggle-group>
            </div>

            <kbq-form-field>
                <kbq-select
                    [compareWith]="compareWith"
                    [showPreselectedValues]="true"
                    [value]="selectedOption"
                    [virtualOptionFactory]="virtualOptionFactory"
                    (beforeOpened)="loadOptions()"
                    (closed)="resetOptions()"
                >
                    <kbq-form-field noBorders kbqSelectSearch>
                        <i kbq-icon="kbq-magnifying-glass_16" kbqPrefix></i>
                        <input kbqInput type="text" [formControl]="searchControl" />
                        <kbq-cleaner />
                    </kbq-form-field>

                    @if (state$ | async; as state) {
                        @switch (state.status) {
                            @case ('loading') {
                                <kbq-select-loading />
                            }
                            @case ('empty') {
                                <div kbq-select-search-empty-result>{{ t().nothingFound }}</div>
                            }
                            @case ('error') {
                                <!--{{ state.error.message }}-->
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
                                @for (option of state.data; track option) {
                                    <kbq-option [value]="option">
                                        <span
                                            [innerHTML]="option.label | kbqHighlightBackground: searchControl.value"
                                        ></span>
                                    </kbq-option>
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
export class SelectLoadingExample {
    protected readonly facade = inject(SelectFacade);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected selectedOption: Option = { id: 0, label: 'Option #0' };
    readonly state$ = this.facade.state$;
    readonly searchControl = new FormControl('');

    constructor() {
        this.searchControl.valueChanges
            .pipe(takeUntilDestroyed())
            .subscribe((value) => this.facade.setSearch(value ?? ''));
    }

    protected readonly compareWith = (a: Option | null, b: Option | null) => a?.id === b?.id;

    protected readonly virtualOptionFactory = (value: Option) => new KbqVirtualOption(value, false, value.label);

    protected resetOptions() {
        // used as an example to show loading every time the select is opened
        this.facade.reset();
    }

    protected loadOptions() {
        // used as an example to show loading every time the select is opened
        this.searchControl.setValue('');
    }

    protected reloadOptions() {
        // used as an example to demonstrate a repeated request
        this.searchControl.setValue('');
    }
}
