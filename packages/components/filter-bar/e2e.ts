import {
    type AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    signal,
    type TemplateRef,
    viewChild
} from '@angular/core';
import type { DateTime } from 'luxon';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { DateAdapter, KbqHighlightModule } from '@koobiq/components/core';
import { KbqIcon } from '@koobiq/components/icon';
import { KbqFilterBarModule } from './filter-bar.module';
import {
    kbqBuildTree,
    type KbqFilter,
    type KbqPipe,
    type KbqPipeTemplate,
    KbqPipeTypes,
    type KbqTreeSelectNode
} from './filter-bar.types';

const DEV_DATA_OBJECT = {
    'No roles': 'value 0',
    'Management and Configuration': {
        Administrator: { value: 'value 1' },
        Operator: 'value 2',
        User: 'value 3'
    },
    'MP 10': {
        Administrator: 'value 4',
        Operator: 'value 5',
        User: 'value 6'
    },
    'Knowledge Base': {
        Administrator: 'value 7',
        Operator: 'value 8',
        User: 'value 9'
    }
};

/** One option, long enough to overflow the pipe on its own. */
const E2E_LONG_VALUE = { name: 'Исходный код и развернутое приложение веб-сервиса', id: '1' };

/**
 * Pipe widths: a saved-filter name over its max width, a pipe whose name and value are both too long, a
 * removable pipe with a short name next to a long value, and an input pipe, which keeps its own width.
 *
 * Names and values are projected into the default slot of a `kbq-button`, i.e. they land inside
 * `.kbq-button-text`: as plain inline boxes `overflow` and `text-overflow` would not apply to them at all
 * and the pipe value would spill out. Name and value are sized as two grid tracks — as flex items they
 * gave up the same share of their width, which left a three-character name at a single glyph.
 */
@Component({
    selector: 'e2e-filter-bar-pipe-truncation',
    imports: [KbqFilterBarModule],
    template: `
        <div data-testid="e2eScreenshotTarget">
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filter">
                <kbq-filters [filters]="[filter]" />

                @for (pipe of filter.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }
            </kbq-filter-bar>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarPipeTruncation'
    }
})
export class E2eFilterBarPipeTruncation {
    readonly pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'Text',
            type: KbqPipeTypes.Text,

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'MultiSelect',
            id: 'E2ELongValue',
            type: KbqPipeTypes.MultiSelect,
            values: [E2E_LONG_VALUE],

            cleanable: false,
            removable: true,
            disabled: false
        },
        {
            name: 'Input',
            id: 'E2EInput',
            type: KbqPipeTypes.Input,

            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
    readonly filter: KbqFilter = {
        name: 'Очень длинное название сохранённого фильтра',
        readonly: false,
        disabled: false,
        changed: false,
        saved: true,
        pipes: [
            {
                name: 'Очень длинное название фильтра',
                value: 'и не менее длинное значение фильтра',
                type: KbqPipeTypes.Text,

                cleanable: false,
                removable: false,
                disabled: false
            },
            // A name far under 20 characters in a multi-select pipe: the combination that used to collapse to
            // one glyph.
            {
                name: 'Тип',
                id: 'E2ELongValue',
                value: [E2E_LONG_VALUE],
                type: KbqPipeTypes.MultiSelect,

                cleanable: false,
                removable: true,
                disabled: false
            },
            {
                name: 'Поиск',
                id: 'E2EInput',
                value: null,
                type: KbqPipeTypes.Input,

                cleanable: false,
                removable: false,
                disabled: false
            }
        ]
    };
}

@Component({
    selector: 'e2e-filter-bar-filters',
    imports: [KbqFilterBarModule],
    template: `
        <div data-testid="e2eScreenshotTarget">
            @for (filter of filters; track $index) {
                <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filter">
                    <kbq-filters [filters]="savedFilters" />

                    @for (pipe of filter?.pipes; track pipe) {
                        <ng-container *kbqPipe="pipe" />
                    }

                    <kbq-pipe-add />
                </kbq-filter-bar>
                <br />
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarFilters'
    }
})
export class E2eFilterBarFilters {
    readonly pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'Text',
            type: KbqPipeTypes.Text,

            cleanable: false,
            removable: false,
            disabled: false
        }
    ];

    /** Options of the saved-filters dropdown. Only the trigger is captured, so one entry is enough. */
    readonly savedFilters: KbqFilter[] = [
        { name: 'saved', readonly: false, disabled: false, changed: false, saved: true, pipes: [] }
    ];

    /**
     * One bar per state of the `kbq-filters` trigger: no filter, then each combination that renders an
     * adjacent action button (save-as-new / actions) next to the trigger.
     */
    readonly filters: (KbqFilter | null)[] = [
        null,
        this.buildFilter('changed', { changed: true, saved: false }),
        this.buildFilter('saved', { changed: false, saved: true }),
        this.buildFilter('saved and changed', { changed: true, saved: true })
    ];

    private buildFilter(name: string, state: Pick<KbqFilter, 'changed' | 'saved'>): KbqFilter {
        return {
            name,
            readonly: false,
            disabled: false,
            ...state,
            pipes: [
                {
                    name: 'pipe',
                    value: 'value',
                    type: KbqPipeTypes.Text,

                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ]
        };
    }
}

@Component({
    selector: 'e2e-filter-bar-states',
    imports: [KbqFilterBarModule, KbqIcon, KbqLuxonDateModule],
    template: `
        <div data-testid="e2eScreenshotTarget">
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filters[0] ?? null">
                @for (pipe of filters[0]?.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }

                <kbq-pipe-add />

                <kbq-filter-reset />
            </kbq-filter-bar>
            <br />
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [selectedAllEqualsSelectedNothing]="false">
                @for (pipe of filters[1]?.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }

                <kbq-pipe-add />

                <kbq-filter-reset />
            </kbq-filter-bar>
            <br />
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filters[2] ?? null">
                @for (pipe of filters[2]?.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }

                <kbq-pipe-add />

                <kbq-filter-reset />
            </kbq-filter-bar>
            <br />
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filters[3] ?? null">
                @for (pipe of filters[3]?.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }

                <kbq-pipe-add />

                <kbq-filter-reset />
            </kbq-filter-bar>
            <br />
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filters[4] ?? null">
                @for (pipe of filters[4]?.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }

                <kbq-pipe-add />

                <kbq-filter-reset />
            </kbq-filter-bar>
            <br />
            <kbq-filter-bar
                [pipeTemplates]="pipeTemplates"
                [filter]="filters[5] ?? null"
                [selectedAllEqualsSelectedNothing]="false"
            >
                @for (pipe of filters[5]?.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }

                <kbq-pipe-add />

                <kbq-filter-reset />
            </kbq-filter-bar>
            <br />
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filters[6] ?? null">
                @for (pipe of filters[6]?.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }

                <kbq-pipe-add />

                <kbq-filter-reset />
            </kbq-filter-bar>
            <br />
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filters[7] ?? null">
                @for (pipe of filters[7]?.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }

                <kbq-pipe-add />

                <kbq-filter-reset />
            </kbq-filter-bar>
        </div>

        <ng-template #optionTemplate let-option="option">
            <i kbq-icon="kbq-square_16" [color]="option.type"></i>
            {{ option.name }}
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarStates'
    }
})
export class E2eFilterBarStates implements AfterViewInit {
    readonly adapter = inject(DateAdapter<DateTime>);

    readonly optionTemplate = viewChild.required<TemplateRef<any>>('optionTemplate');

    pipeTemplates: KbqPipeTemplate[] = [];
    dateTime = this.adapter.createDateTime(2025, 11, 12, 10, 10, 10, 10);
    filters: KbqFilter[] = [
        {
            name: 'select',
            readonly: false,
            disabled: false,
            changed: false,
            saved: false,
            pipes: [
                {
                    name: 'required',
                    id: 'E2ESelect',
                    value: { name: 'Не определен', id: '1' },
                    type: KbqPipeTypes.Select,

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable',
                    id: 'E2ESelect',
                    value: { name: 'Не определен', id: '1' },
                    type: KbqPipeTypes.Select,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable empty',
                    id: 'E2ESelect',
                    value: null,
                    type: KbqPipeTypes.Select,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'removable',
                    id: 'E2ESelect',
                    value: { name: 'Не определен', id: '1' },
                    type: KbqPipeTypes.Select,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'removable empty',
                    id: 'E2ESelect',
                    value: null,
                    type: KbqPipeTypes.Select,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'disabled',
                    id: 'E2ESelect',
                    value: { name: 'Не определен', id: '1' },
                    type: KbqPipeTypes.Select,

                    cleanable: false,
                    removable: false,
                    disabled: true
                },
                {
                    name: 'disabled empty',
                    id: 'E2ESelect',
                    value: null,
                    type: KbqPipeTypes.Select,

                    cleanable: false,
                    removable: false,
                    disabled: true
                }
            ]
        },
        {
            name: 'multiSelect',
            readonly: false,
            disabled: false,
            changed: false,
            saved: false,
            pipes: [
                {
                    name: 'required',
                    id: 'E2EMultiSelect',
                    value: [
                        { name: 'Не определен', id: '1' },
                        { name: 'Легитимное действие', id: '2' }
                    ],
                    type: KbqPipeTypes.MultiSelect,

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable',
                    id: 'E2EMultiSelect',
                    value: [
                        { name: 'Не определен', id: '1' },
                        { name: 'Легитимное действие', id: '2' }
                    ],
                    type: KbqPipeTypes.MultiSelect,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable empty',
                    id: 'E2EMultiSelect',
                    value: null,
                    type: KbqPipeTypes.MultiSelect,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'removable',
                    id: 'E2EMultiSelect',
                    value: [
                        { name: 'Не определен', id: '1' },
                        { name: 'Легитимное действие', id: '2' }
                    ],
                    type: KbqPipeTypes.MultiSelect,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'removable empty',
                    id: 'E2EMultiSelect',
                    value: null,
                    type: KbqPipeTypes.MultiSelect,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'disabled',
                    id: 'E2EMultiSelect',
                    value: [
                        { name: 'Не определен', id: '1' },
                        { name: 'Легитимное действие', id: '2' }
                    ],
                    type: KbqPipeTypes.MultiSelect,

                    cleanable: false,
                    removable: false,
                    disabled: true
                },
                {
                    name: 'disabled empty',
                    id: 'E2EMultiSelect',
                    value: null,
                    type: KbqPipeTypes.MultiSelect,

                    cleanable: false,
                    removable: false,
                    disabled: true
                }
            ]
        },
        {
            name: 'text',
            readonly: false,
            disabled: false,
            changed: false,
            saved: false,
            pipes: [
                {
                    name: 'long-name,long-name,long-name,long-name,long-name,long-name,long-name,long-name,long-name',
                    value: 'value',
                    type: KbqPipeTypes.Text,

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'name',
                    type: KbqPipeTypes.Text,
                    value: 'long-value,long-value,long-value,long-value,long-value,long-value,long-value,long-value,',

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'long-name,long-name,long-name,long-name,long-name,long-name,long-name,long-name,long-name',
                    value: 'long-value,long-value,long-value,long-value,long-value,long-value,long-value,long-value,',
                    type: KbqPipeTypes.Text,

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable',
                    value: 'value,',
                    type: KbqPipeTypes.Text,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable empty',
                    value: null,
                    type: KbqPipeTypes.Text,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'removable',
                    value: 'value',
                    type: KbqPipeTypes.Text,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'removable empty',
                    value: null,
                    type: KbqPipeTypes.Text,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'disabled',
                    value: 'value',
                    type: KbqPipeTypes.Text,

                    cleanable: false,
                    removable: false,
                    disabled: true
                },
                {
                    name: 'disabled empty',
                    value: null,
                    type: KbqPipeTypes.Text,

                    cleanable: false,
                    removable: false,
                    disabled: true
                }
            ]
        },
        {
            name: 'date',
            readonly: false,
            disabled: false,
            changed: false,
            saved: false,
            pipes: [
                {
                    name: 'required',
                    value: {
                        start: this.dateTime,
                        end: this.dateTime.minus({ days: 3 }).toISO()
                    },
                    type: KbqPipeTypes.Date,

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable',
                    value: {
                        start: this.dateTime.toISO(),
                        end: this.dateTime.minus({ days: 3 }).toISO()
                    },
                    type: KbqPipeTypes.Date,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable empty',
                    value: null,
                    type: KbqPipeTypes.Date,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'removable',
                    value: { name: 'Последний день', start: { days: -1 }, end: null },
                    type: KbqPipeTypes.Date,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'removable empty',
                    value: null,
                    type: KbqPipeTypes.Date,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'disabled',
                    value: { name: 'Последний день', start: { days: -1 }, end: null },
                    type: KbqPipeTypes.Date,

                    cleanable: false,
                    removable: false,
                    disabled: true
                },
                {
                    name: 'disabled empty',
                    value: null,
                    type: KbqPipeTypes.Date,

                    cleanable: false,
                    removable: false,
                    disabled: true
                }
            ]
        },
        {
            name: 'datetime',
            readonly: false,
            disabled: false,
            changed: false,
            saved: false,
            pipes: [
                {
                    name: 'required',
                    value: {
                        start: this.dateTime.toISO(),
                        end: this.dateTime.minus({ days: 3 }).toISO()
                    },
                    type: KbqPipeTypes.Datetime,

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable',
                    value: {
                        start: this.dateTime.toISO(),
                        end: this.dateTime.minus({ days: 3 }).toISO()
                    },
                    type: KbqPipeTypes.Datetime,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable empty',
                    value: null,
                    type: KbqPipeTypes.Datetime,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'removable',
                    value: { name: 'Последний день', start: { days: -1 }, end: null },
                    type: KbqPipeTypes.Datetime,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'removable empty',
                    value: null,
                    type: KbqPipeTypes.Datetime,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'disabled',
                    value: { name: 'Последний день', start: { days: -1 }, end: null },
                    type: KbqPipeTypes.Datetime,

                    cleanable: false,
                    removable: false,
                    disabled: true
                },
                {
                    name: 'disabled empty',
                    value: null,
                    type: KbqPipeTypes.Datetime,

                    cleanable: false,
                    removable: false,
                    disabled: true
                }
            ]
        },
        {
            name: 'tree-select',
            readonly: false,
            disabled: false,
            changed: false,
            saved: false,
            pipes: [
                {
                    name: 'required',
                    id: 'E2ETreeSelect',
                    value: 'value 0',
                    type: KbqPipeTypes.TreeSelect,

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable',
                    id: 'E2ETreeSelect',
                    value: 'value 0',
                    type: KbqPipeTypes.TreeSelect,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable empty',
                    id: 'E2ETreeSelect',
                    value: null,
                    type: KbqPipeTypes.TreeSelect,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'removable',
                    id: 'E2ETreeSelect',
                    value: 'value 0',
                    type: KbqPipeTypes.TreeSelect,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'removable empty',
                    id: 'E2ETreeSelect',
                    value: null,
                    type: KbqPipeTypes.TreeSelect,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'disabled',
                    id: 'E2ETreeSelect',
                    value: 'value 0',
                    type: KbqPipeTypes.TreeSelect,

                    cleanable: false,
                    removable: false,
                    disabled: true
                },
                {
                    name: 'disabled empty',
                    id: 'E2ETreeSelect',
                    value: null,
                    type: KbqPipeTypes.TreeSelect,

                    cleanable: false,
                    removable: false,
                    disabled: true
                }
            ]
        },
        {
            name: 'multi-tree-select',
            readonly: false,
            disabled: false,
            changed: false,
            saved: false,
            pipes: [
                {
                    name: 'required',
                    id: 'E2EMultiTreeSelect',
                    value: ['value 0'],
                    type: KbqPipeTypes.MultiTreeSelect,

                    search: true,

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable',
                    id: 'E2EMultiTreeSelect',
                    value: ['value 2', 'value 3'],
                    type: KbqPipeTypes.MultiTreeSelect,

                    search: true,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable empty',
                    id: 'E2EMultiTreeSelect',
                    value: null,
                    type: KbqPipeTypes.MultiTreeSelect,

                    search: true,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'removable',
                    id: 'E2EMultiTreeSelect',
                    value: ['value 2', 'value 3'],
                    type: KbqPipeTypes.MultiTreeSelect,

                    search: true,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'removable empty',
                    id: 'E2EMultiTreeSelect',
                    value: null,
                    type: KbqPipeTypes.MultiTreeSelect,

                    search: true,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'disabled',
                    id: 'E2EMultiTreeSelect',
                    value: ['value 2', 'value 3'],
                    type: KbqPipeTypes.MultiTreeSelect,

                    cleanable: false,
                    removable: false,
                    disabled: true
                },
                {
                    name: 'disabled empty',
                    id: 'E2EMultiTreeSelect',
                    value: [],
                    type: KbqPipeTypes.MultiTreeSelect,

                    cleanable: false,
                    removable: false,
                    disabled: true
                }
            ]
        },
        {
            name: 'input',
            readonly: false,
            disabled: false,
            changed: false,
            saved: false,
            pipes: [
                {
                    name: 'long-name,long-name,long-name,long-name,long-name,long-name,long-name,long-name,long-name',
                    value: 'value',
                    type: KbqPipeTypes.Input,

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'name',
                    value: 'long-value,long-value,long-value,long-value,long-value,long-value,long-value,long-value,',
                    type: KbqPipeTypes.Input,

                    cleanable: false,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable',
                    value: 'value,',
                    type: KbqPipeTypes.Input,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    name: 'cleanable empty',
                    value: null,
                    type: KbqPipeTypes.Input,

                    cleanable: true,
                    removable: false,
                    disabled: false
                },
                {
                    // `removable` is not surfaced by this pipe — it renders the same as the plain state.
                    name: 'removable',
                    value: 'value',
                    type: KbqPipeTypes.Input,

                    cleanable: false,
                    removable: true,
                    disabled: false
                },
                {
                    name: 'disabled',
                    value: 'value',
                    type: KbqPipeTypes.Input,

                    cleanable: true,
                    removable: false,
                    disabled: true
                },
                {
                    name: 'disabled empty',
                    value: null,
                    type: KbqPipeTypes.Input,

                    cleanable: true,
                    removable: false,
                    disabled: true
                }
            ]
        }
    ];

    ngAfterViewInit(): void {
        this.pipeTemplates = [
            {
                name: 'Select',
                id: 'E2ESelect',
                type: KbqPipeTypes.Select,
                values: [
                    { name: 'Option 1', id: '1', type: 'error' },
                    { name: 'Option 2', id: '2', type: 'warning' },
                    { name: 'Option 3', id: '3', type: 'success' },
                    { name: 'Option 4', id: '4', type: 'error' },
                    { name: 'Option 5', id: '5', type: 'warning' },
                    { name: 'Option 6', id: '6', type: 'success' },
                    { name: 'Option 7', id: '7', type: 'error' },
                    { name: 'Option 8', id: '8', type: 'warning' },
                    { name: 'Option 9', id: '9', type: 'success' },
                    { name: 'Option 10', id: '10', type: 'error' }
                ],
                valueTemplate: this.optionTemplate(),

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'MultiSelect',
                id: 'E2EMultiSelect',
                type: KbqPipeTypes.MultiSelect,
                values: [
                    { name: 'Option 1', id: '1', type: 'error' },
                    { name: 'Option 2', id: '2', type: 'warning' },
                    { name: 'Option 3', id: '3', type: 'success' },
                    { name: 'Option 4', id: '4', type: 'error' },
                    { name: 'Option 5', id: '5', type: 'warning' },
                    { name: 'Option 6', id: '6', type: 'success' },
                    { name: 'Option 7', id: '7', type: 'error' },
                    { name: 'Option 8', id: '8', type: 'warning' },
                    { name: 'Option 9', id: '9', type: 'success' },
                    { name: 'Option 10', id: '10', type: 'error' }
                ],
                valueTemplate: this.optionTemplate(),

                cleanable: false,
                removable: true,
                disabled: false
            },
            {
                name: 'TreeSelect',
                id: 'E2ETreeSelect',
                type: KbqPipeTypes.TreeSelect,
                values: kbqBuildTree(DEV_DATA_OBJECT, 0),

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'MultiTreeSelect',
                id: 'E2EMultiTreeSelect',
                type: KbqPipeTypes.MultiTreeSelect,
                values: kbqBuildTree(DEV_DATA_OBJECT, 0),

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'Input',
                id: 'E2EInput',
                type: KbqPipeTypes.Input,

                cleanable: true,
                removable: false,
                disabled: false
            }
        ];
    }
}

/**
 * Pipes covering both directions of `panelMaxHeight`: two `select` pipes left at the 256px default to pin
 * the "eight 32px options fit without a scrollbar" contract from either side, a `multi-tree-select` pipe
 * also left at the default so the tree panel is checked against the same token, and two pipes
 * (`multi-select`, `tree-select`) exercising a template-supplied cap. The panel is portaled out of the bar,
 * so only a real browser can tell whether the token reaches `__content` and whether the list actually
 * scrolls — JSDOM computes no cascade and no layout.
 */
@Component({
    selector: 'e2e-filter-bar-panel-max-height',
    imports: [KbqFilterBarModule],
    template: `
        <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filter">
            @for (pipe of filter.pipes; track pipe) {
                <ng-container *kbqPipe="pipe" />
            }
        </kbq-filter-bar>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarPanelMaxHeight'
    }
})
export class E2eFilterBarPanelMaxHeight {
    readonly pipeTemplates: KbqPipeTemplate[] = [
        {
            // 8 × 32px == the 256px default exactly: the list must not scroll.
            name: 'Select 8',
            id: 'E2ESelectEightOptions',
            type: KbqPipeTypes.Select,
            values: this.buildOptions(8),

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            // One option past the default: the same list must scroll.
            name: 'Select 9',
            id: 'E2ESelectNineOptions',
            type: KbqPipeTypes.Select,
            values: this.buildOptions(9),

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'MultiSelect',
            id: 'E2EMultiSelectCappedHeight',
            type: KbqPipeTypes.MultiSelect,
            values: this.buildOptions(30),
            panelMaxHeight: 192,

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'TreeSelect',
            id: 'E2ETreeSelectCappedHeight',
            type: KbqPipeTypes.TreeSelect,
            values: kbqBuildTree(DEV_DATA_OBJECT, 0),
            panelMaxHeight: 128,

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'MultiTreeSelect',
            id: 'E2EMultiTreeSelectDefaultHeight',
            type: KbqPipeTypes.MultiTreeSelect,
            values: kbqBuildTree(DEV_DATA_OBJECT, 0),

            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
    readonly filter: KbqFilter = {
        name: 'panelMaxHeight',
        readonly: false,
        disabled: false,
        changed: false,
        saved: false,
        pipes: [
            {
                name: 'Select 8',
                id: 'E2ESelectEightOptions',
                type: KbqPipeTypes.Select,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'Select 9',
                id: 'E2ESelectNineOptions',
                type: KbqPipeTypes.Select,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'MultiSelect',
                id: 'E2EMultiSelectCappedHeight',
                type: KbqPipeTypes.MultiSelect,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'TreeSelect',
                id: 'E2ETreeSelectCappedHeight',
                type: KbqPipeTypes.TreeSelect,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'MultiTreeSelect',
                id: 'E2EMultiTreeSelectDefaultHeight',
                type: KbqPipeTypes.MultiTreeSelect,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            }
        ]
    };

    private buildOptions(count: number) {
        return Array.from({ length: count }, (_, index) => ({ name: `Option ${index + 1}`, id: `${index + 1}` }));
    }
}

/** Captioned and custom options in select and tree pipes, with and without `multilineOptions`. */
@Component({
    selector: 'e2e-filter-bar-option-caption',
    imports: [KbqFilterBarModule],
    template: `
        <div class="e2e-filter-bar-option-caption__target" data-testid="e2eScreenshotTarget">
            <kbq-filter-bar [pipeTemplates]="pipeTemplates()" [filter]="filter">
                @for (pipe of filter.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }
            </kbq-filter-bar>
        </div>

        <ng-template #treeOptionTemplate let-option="option">
            <div class="e2e-custom-tree-option">{{ option.name }}</div>
            <div class="kbq-option-caption">{{ option.caption }}</div>
        </ng-template>
    `,
    styles: `
        :host {
            display: block;
            padding: 8px;
        }

        /* The panel is portaled into the overlay, so the target needs room for it to overlap. */
        .e2e-filter-bar-option-caption__target {
            height: 240px;
            width: 1000px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarOptionCaption'
    }
})
export class E2eFilterBarOptionCaption {
    readonly treeOptionTemplate = viewChild<TemplateRef<any>>('treeOptionTemplate');

    private readonly values = [
        {
            // Long enough to reach the panel's maximum width (640px), below which neither mode is observable.
            name: 'Warning: additional information about the event that is far too long to be shown on a single line of the dropdown panel',
            id: 'warning',
            value: 'warning',
            caption: 'A caption long enough to need a second line of its own once the panel stops growing'
        },
        { name: 'Event: Action', id: 'action', value: 'action', caption: 'action' },
        { name: 'Event: Threat type', id: 'threat', value: 'threat', caption: 'category.generic' }
    ];
    private readonly treeValues = [
        {
            name: 'Event fields',
            value: 'event',
            caption: 'event',
            children: [
                {
                    name: this.values[0]?.name,
                    value: 'warning',
                    caption: this.values[0]?.caption,
                    children: null
                },
                { name: 'Event: Action', value: 'action', caption: 'action', children: null }
            ]
        }
    ];

    readonly pipeTemplates = computed<KbqPipeTemplate[]>(() => [
        {
            name: 'Truncated',
            id: 'E2eCaptionTruncated',
            type: KbqPipeTypes.MultiSelect,
            values: this.values,

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'Multiline',
            id: 'E2eCaptionMultiline',
            type: KbqPipeTypes.MultiSelect,
            values: this.values,
            multilineOptions: true,

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'Select',
            id: 'E2eCaptionSelect',
            type: KbqPipeTypes.Select,
            values: this.values,
            multilineOptions: true,

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'Tree truncated',
            id: 'E2eCaptionTreeTruncated',
            type: KbqPipeTypes.TreeSelect,
            values: this.treeValues,

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'Tree custom',
            id: 'E2eCaptionTreeCustom',
            type: KbqPipeTypes.TreeSelect,
            values: this.treeValues,
            valueTemplate: this.treeOptionTemplate(),
            multilineOptions: true,

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'Multi tree',
            id: 'E2eCaptionMultiTree',
            type: KbqPipeTypes.MultiTreeSelect,
            values: this.treeValues,
            multilineOptions: true,

            cleanable: false,
            removable: false,
            disabled: false
        }
    ]);
    readonly filter: KbqFilter = {
        name: '',
        readonly: false,
        disabled: false,
        changed: false,
        saved: false,
        pipes: [
            {
                name: 'Truncated',
                id: 'E2eCaptionTruncated',
                type: KbqPipeTypes.MultiSelect,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'Multiline',
                id: 'E2eCaptionMultiline',
                type: KbqPipeTypes.MultiSelect,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'Select',
                id: 'E2eCaptionSelect',
                type: KbqPipeTypes.Select,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'Tree truncated',
                id: 'E2eCaptionTreeTruncated',
                type: KbqPipeTypes.TreeSelect,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'Tree custom',
                id: 'E2eCaptionTreeCustom',
                type: KbqPipeTypes.TreeSelect,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'Multi tree',
                id: 'E2eCaptionMultiTree',
                type: KbqPipeTypes.MultiTreeSelect,
                value: null,

                cleanable: false,
                removable: false,
                disabled: false
            }
        ]
    };
}

/**
 * A cleanable pipe that starts empty, beside one that starts with a value. Both halves of a pipe — its
 * trigger and its clear button — have to carry the same style, and that style has to follow a value
 * chosen after initialization.
 *
 * Deliberately without `[filter]`: an unbound filter never moves, and neither does the `data` reference a
 * pipe mutates in place, so nothing in the signal graph reacts to the pipe gaining or losing its value.
 * That is the configuration the two halves used to disagree in.
 */
@Component({
    selector: 'e2e-filter-bar-pipe-fill',
    imports: [KbqFilterBarModule],
    template: `
        <div class="e2e-filter-bar-pipe-fill__target" data-testid="e2eScreenshotTarget">
            <kbq-filter-bar [pipeTemplates]="pipeTemplates">
                @for (pipe of pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }
            </kbq-filter-bar>
        </div>
    `,
    styles: `
        /* Tall enough that a click below the bar still lands inside <body>, which is where CDK listens
           for the outside pointer events that close a select panel. */
        :host {
            display: block;
            padding: 8px;

            min-height: 200px;
        }

        .e2e-filter-bar-pipe-fill__target {
            width: 600px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarPipeFill'
    }
})
export class E2eFilterBarPipeFill {
    private readonly values = [
        { name: 'Option 1', id: '1', value: 'value1' },
        { name: 'Option 2', id: '2', value: 'value2' },
        { name: 'Option 3', id: '3', value: 'value3' }
    ];

    readonly pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'Select',
            id: 'E2ePipeFillSelect',
            type: KbqPipeTypes.Select,
            values: this.values,

            cleanable: true,
            removable: false,
            disabled: false
        },
        {
            name: 'MultiSelect',
            id: 'E2ePipeFillMultiSelect',
            type: KbqPipeTypes.MultiSelect,
            values: this.values,

            cleanable: true,
            removable: false,
            disabled: false
        },
        {
            name: 'Persistent',
            id: 'E2ePipeFillPersistent',
            type: KbqPipeTypes.Select,
            values: this.values,

            cleanable: true,
            removable: true,
            disabled: false
        }
    ];
    readonly pipes: KbqPipe[] = [
        {
            name: 'Select',
            id: 'E2ePipeFillSelect',
            type: KbqPipeTypes.Select,
            value: this.values[0],

            cleanable: true,
            removable: false,
            disabled: false
        },
        {
            name: 'MultiSelect',
            id: 'E2ePipeFillMultiSelect',
            type: KbqPipeTypes.MultiSelect,
            value: null,

            cleanable: true,
            removable: false,
            disabled: false
        },
        // Cleanable AND removable: its clear button empties the pipe instead of removing it, and stays
        // mounted afterwards, so this is the one pipe on the route that shows both halves while empty.
        {
            name: 'Persistent',
            id: 'E2ePipeFillPersistent',
            type: KbqPipeTypes.Select,
            value: this.values[1],

            cleanable: true,
            removable: true,
            disabled: false
        }
    ];
}

/**
 * A pipe of every select-family type without values: each dropdown shows the "no options" message in place of
 * the list, with no search field and no "select all" row. The first one is the removable `select` of the design.
 */
@Component({
    selector: 'e2e-filter-bar-no-options',
    imports: [KbqFilterBarModule],
    template: `
        <div class="e2e-filter-bar-no-options__target" data-testid="e2eScreenshotTarget">
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filter">
                @for (pipe of filter.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }
            </kbq-filter-bar>
        </div>
    `,
    styles: `
        :host {
            display: block;
            padding: 8px;
        }

        /* The panel is portaled into the overlay, so the target needs room for it to overlap. */
        .e2e-filter-bar-no-options__target {
            height: 160px;
            width: 720px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarNoOptions'
    }
})
export class E2eFilterBarNoOptions {
    readonly pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'Tenant',
            id: 'E2eNoOptionsSelect',
            type: KbqPipeTypes.Select,
            values: [],

            cleanable: false,
            removable: true,
            disabled: false
        },
        {
            name: 'MultiSelect',
            id: 'E2eNoOptionsMultiSelect',
            type: KbqPipeTypes.MultiSelect,
            values: [],

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'TreeSelect',
            id: 'E2eNoOptionsTreeSelect',
            type: KbqPipeTypes.TreeSelect,
            values: [],

            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'MultiTreeSelect',
            id: 'E2eNoOptionsMultiTreeSelect',
            type: KbqPipeTypes.MultiTreeSelect,
            values: [],

            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
    readonly filter: KbqFilter = {
        name: '',
        readonly: false,
        disabled: false,
        changed: false,
        saved: false,
        pipes: [
            {
                name: 'Tenant',
                id: 'E2eNoOptionsSelect',
                type: KbqPipeTypes.Select,
                value: null,
                search: true,

                cleanable: false,
                removable: true,
                disabled: false
            },
            {
                name: 'MultiSelect',
                id: 'E2eNoOptionsMultiSelect',
                type: KbqPipeTypes.MultiSelect,
                value: null,
                search: true,
                selectAll: true,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'TreeSelect',
                id: 'E2eNoOptionsTreeSelect',
                type: KbqPipeTypes.TreeSelect,
                value: null,
                search: true,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'MultiTreeSelect',
                id: 'E2eNoOptionsMultiTreeSelect',
                type: KbqPipeTypes.MultiTreeSelect,
                value: null,
                search: true,
                selectAll: true,

                cleanable: false,
                removable: false,
                disabled: false
            }
        ]
    };
}

/**
 * A date pipe whose template has no presets: it opens straight on the period editor, with no back button. The fixed
 * value keeps the inputs and the calendar the same from day to day.
 */
@Component({
    selector: 'e2e-filter-bar-date-without-values',
    imports: [KbqFilterBarModule, KbqLuxonDateModule],
    template: `
        <div class="e2e-filter-bar-date-without-values__target" data-testid="e2eScreenshotTarget">
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filter">
                @for (pipe of filter.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }
            </kbq-filter-bar>
        </div>
    `,
    styles: `
        :host {
            display: block;
            padding: 8px;
        }

        /* The editor is portaled into the overlay, so the target needs room for it to overlap. */
        .e2e-filter-bar-date-without-values__target {
            height: 520px;
            width: 360px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarDateWithoutValues'
    }
})
export class E2eFilterBarDateWithoutValues {
    readonly pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'Date',
            id: 'E2eDateWithoutValues',
            type: KbqPipeTypes.Date,

            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
    readonly filter: KbqFilter = {
        name: '',
        readonly: false,
        disabled: false,
        changed: false,
        saved: false,
        pipes: [
            {
                name: 'Date',
                id: 'E2eDateWithoutValues',
                type: KbqPipeTypes.Date,
                value: { start: '2025-03-10T00:00:00', end: '2025-03-14T00:00:00' },

                cleanable: false,
                removable: false,
                disabled: false
            }
        ]
    };
}

/**
 * A date pipe whose period runs backwards, which shows a hint under the period editor. A template without presets opens
 * straight on the period editor, and the fixed value keeps the inputs and the calendar the same from day to day.
 */
@Component({
    selector: 'e2e-filter-bar-date-with-hint',
    imports: [KbqFilterBarModule, KbqLuxonDateModule],
    template: `
        <div class="e2e-filter-bar-date-with-hint__target" data-testid="e2eScreenshotTarget">
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filter">
                @for (pipe of filter.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }
            </kbq-filter-bar>
        </div>
    `,
    styles: `
        :host {
            display: block;
            padding: 8px;
        }

        /* The editor is portaled into the overlay, so the target needs room for it to overlap. */
        .e2e-filter-bar-date-with-hint__target {
            height: 560px;
            width: 360px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarDateWithHint'
    }
})
export class E2eFilterBarDateWithHint {
    readonly pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'Date',
            id: 'E2eDateWithHint',
            type: KbqPipeTypes.Date,

            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
    readonly filter: KbqFilter = {
        name: '',
        readonly: false,
        disabled: false,
        changed: false,
        saved: false,
        pipes: [
            {
                name: 'Date',
                id: 'E2eDateWithHint',
                type: KbqPipeTypes.Date,
                value: { start: '2025-03-14T00:00:00', end: '2025-03-10T00:00:00' },

                cleanable: false,
                removable: false,
                disabled: false
            }
        ]
    };
}

interface CustomTreeNode extends Omit<KbqTreeSelectNode, 'children'> {
    children: CustomTreeNode[] | null;
    icon?: string;
    color?: string;
    count?: number;
}

const CUSTOM_TREE_DATA: CustomTreeNode[] = [
    {
        name: 'Установлен',
        value: 'installed',
        icon: 'kbq-check_16',
        color: 'success',
        children: [
            { name: '4.3.0.269', value: '4.3.0.269', count: 0, children: null },
            { name: '5.0.0.0', value: '5.0.0.0', count: 210, children: null }
        ]
    },
    {
        name: 'Ошибка',
        value: 'error',
        icon: 'kbq-triangle-exclamation_16',
        color: 'error',
        children: [
            {
                name: 'Операционная система активного узла несовместима с текущей версией агента',
                value: 'incompatible-os',
                count: 789,
                children: null
            },
            {
                name: 'Ошибки неопределенного характера',
                value: 'unknown-error',
                count: 12345,
                children: null
            }
        ]
    }
];

@Component({
    selector: 'e2e-filter-bar-multi-tree-select-value-template',
    imports: [KbqFilterBarModule, KbqHighlightModule, KbqIcon],
    template: `
        <div class="e2e-filter-bar-multi-tree-select-value-template__target" data-testid="e2eScreenshotTarget">
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filter">
                @for (pipe of filter.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }
            </kbq-filter-bar>
        </div>

        <button data-testid="e2eMultilineOptionsToggle" (click)="toggleMultilineOptions()">
            Toggle multiline options
        </button>

        <ng-template #optionTemplate let-option="option" let-search="search">
            <div class="e2e-filter-bar-multi-tree-select-value-template__node">
                @if (option.icon) {
                    <i
                        class="e2e-filter-bar-multi-tree-select-value-template__icon"
                        aria-hidden="true"
                        [kbq-icon]="option.icon"
                        [color]="option.color"
                    ></i>
                }
                <span
                    class="e2e-filter-bar-multi-tree-select-value-template__name"
                    [innerHTML]="option.name | kbqHighlightBackground: search"
                ></span>
                @if (option.count !== undefined) {
                    <span class="e2e-filter-bar-multi-tree-select-value-template__count">{{ option.count }}</span>
                }
            </div>
        </ng-template>
    `,
    styles: `
        :host {
            display: block;
            padding: 8px;
        }

        .e2e-filter-bar-multi-tree-select-value-template__target {
            width: 380px;
            height: 600px;
        }

        kbq-filter-bar {
            width: 320px;
        }

        .e2e-filter-bar-multi-tree-select-value-template__node {
            display: flex;
            align-items: flex-start;
            gap: var(--kbq-size-s);
            width: 100%;
            min-width: 0;
        }

        .e2e-filter-bar-multi-tree-select-value-template__icon {
            flex: 0 0 auto;
        }

        .e2e-filter-bar-multi-tree-select-value-template__name {
            flex: 1 1 auto;
            min-width: 0;
            overflow-wrap: anywhere;
        }

        .e2e-filter-bar-multi-tree-select-value-template__count {
            flex: 0 0 auto;
            margin-inline-start: auto;
            color: var(--kbq-foreground-contrast-secondary);
            font-variant-numeric: tabular-nums;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarMultiTreeSelectValueTemplate'
    }
})
export class E2eFilterBarMultiTreeSelectValueTemplate implements AfterViewInit {
    readonly optionTemplate = viewChild.required<TemplateRef<any>>('optionTemplate');

    pipeTemplates: KbqPipeTemplate[] = [];
    readonly filter: KbqFilter = {
        name: '',
        readonly: false,
        disabled: false,
        changed: false,
        saved: false,
        pipes: [
            {
                name: 'Состояние',
                id: 'E2eMultiTreeSelectValueTemplate',
                type: KbqPipeTypes.MultiTreeSelect,
                value: null,
                search: true,
                selectAll: true,

                cleanable: false,
                removable: false,
                disabled: false
            }
        ]
    };

    ngAfterViewInit(): void {
        this.pipeTemplates = [
            {
                name: 'Состояние',
                id: 'E2eMultiTreeSelectValueTemplate',
                type: KbqPipeTypes.MultiTreeSelect,
                values: CUSTOM_TREE_DATA,
                valueTemplate: this.optionTemplate(),
                panelMaxHeight: 480,
                multilineOptions: true,

                cleanable: false,
                removable: false,
                disabled: false
            }
        ];
    }

    toggleMultilineOptions(): void {
        this.pipeTemplates = this.pipeTemplates.map((template) => ({
            ...template,
            multilineOptions: !template.multilineOptions
        }));
    }
}

/**
 * `selectAllCounter` in both multi-select pipes: the flat one counts options, the tree one counts leaves,
 * and a third pipe keeps `selectAll` without the counter to pin the off state.
 */
@Component({
    selector: 'e2e-filter-bar-select-all-counter',
    imports: [KbqFilterBarModule],
    template: `
        <div class="e2e-filter-bar-select-all-counter__target" data-testid="e2eScreenshotTarget">
            <kbq-filter-bar [pipeTemplates]="pipeTemplates" [filter]="filter">
                @for (pipe of filter.pipes; track pipe) {
                    <ng-container *kbqPipe="pipe" />
                }
            </kbq-filter-bar>
        </div>
    `,
    styles: `
        :host {
            display: block;
            padding: 8px;
        }

        /* The panel is portaled into the overlay, so the target needs room for it to open inside the viewport. */
        .e2e-filter-bar-select-all-counter__target {
            height: 560px;
            width: 720px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarSelectAllCounter'
    }
})
export class E2eFilterBarSelectAllCounter {
    readonly filter: KbqFilter = {
        name: '',
        readonly: false,
        disabled: false,
        changed: false,
        saved: false,
        pipes: [
            {
                name: 'MultiSelect',
                id: 'E2eSelectAllCounterMultiSelect',
                type: KbqPipeTypes.MultiSelect,
                value: null,

                search: true,
                selectAll: true,
                selectAllCounter: true,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'MultiTreeSelect',
                id: 'E2eSelectAllCounterMultiTreeSelect',
                type: KbqPipeTypes.MultiTreeSelect,
                value: null,

                search: true,
                selectAll: true,
                selectAllCounter: true,

                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'Without Counter',
                id: 'E2eSelectAllCounterOff',
                type: KbqPipeTypes.MultiSelect,
                value: null,

                search: true,
                selectAll: true,

                cleanable: false,
                removable: false,
                disabled: false
            }
        ]
    };
    readonly pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'MultiSelect',
            id: 'E2eSelectAllCounterMultiSelect',
            type: KbqPipeTypes.MultiSelect,
            values: Array.from({ length: 8 }, (_, i) => ({ name: `Option #${i}`, id: i.toString() })),
            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'MultiTreeSelect',
            id: 'E2eSelectAllCounterMultiTreeSelect',
            type: KbqPipeTypes.MultiTreeSelect,
            values: kbqBuildTree(DEV_DATA_OBJECT, 0),
            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'Without Counter',
            id: 'E2eSelectAllCounterOff',
            type: KbqPipeTypes.MultiSelect,
            values: Array.from({ length: 8 }, (_, i) => ({ name: `Item #${i}`, id: i.toString() })),
            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
}

/**
 * One bar of every select-backed pipe plus `kbq-pipe-add`, with `kbq-filter-reset` mounted on
 * demand. `--kbq-form-field-size-height` is declared only on `.kbq-form-field`, so it is set on
 * this host: otherwise `_select.scss`'s 30px inner-box calc is invalid and the trigger stays
 * `auto`, which hides the jump the reset's 32px button would cause (#DS-5926).
 */
@Component({
    selector: 'e2e-filter-bar-reset-height',
    imports: [KbqFilterBarModule],
    template: `
        <kbq-filter-bar data-testid="e2eFilterBarResetHeightBar" [pipeTemplates]="pipeTemplates" [filter]="filter">
            @for (pipe of filter.pipes; track pipe) {
                <ng-container *kbqPipe="pipe" />
            }

            <kbq-pipe-add />

            @if (showReset()) {
                <kbq-filter-reset data-testid="e2eFilterBarResetHeightReset" />
            }
        </kbq-filter-bar>

        <button type="button" data-testid="e2eShowReset" (click)="showReset.set(true)">Show reset</button>
    `,
    styles: `
        :host {
            --kbq-form-field-size-height: var(--kbq-size-3xl);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        'data-testid': 'e2eFilterBarResetHeight'
    }
})
export class E2eFilterBarResetHeight {
    /** Starts hidden so the spec can mount `kbq-filter-reset` on an already-measured bar. */
    protected readonly showReset = signal(false);
    protected readonly filter: KbqFilter = {
        name: 'Filter',
        readonly: false,
        disabled: false,
        changed: true,
        saved: false,
        pipes: [
            {
                name: 'Select',
                id: 'E2ESelectResetHeight',
                value: { name: 'Option 1', id: '1' },
                type: KbqPipeTypes.Select,
                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'MultiSelect',
                id: 'E2EMultiSelectResetHeight',
                value: null,
                type: KbqPipeTypes.MultiSelect,
                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'TreeSelect',
                id: 'E2ETreeSelectResetHeight',
                value: null,
                type: KbqPipeTypes.TreeSelect,
                cleanable: false,
                removable: false,
                disabled: false
            },
            {
                name: 'MultiTreeSelect',
                id: 'E2EMultiTreeSelectResetHeight',
                value: null,
                type: KbqPipeTypes.MultiTreeSelect,
                cleanable: false,
                removable: false,
                disabled: false
            }
        ]
    };
    protected readonly pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'Select',
            id: 'E2ESelectResetHeight',
            type: KbqPipeTypes.Select,
            values: [{ name: 'Option 1', id: '1' }],
            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'MultiSelect',
            id: 'E2EMultiSelectResetHeight',
            type: KbqPipeTypes.MultiSelect,
            values: [{ name: 'Option 1', id: '1' }],
            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'TreeSelect',
            id: 'E2ETreeSelectResetHeight',
            type: KbqPipeTypes.TreeSelect,
            values: kbqBuildTree(DEV_DATA_OBJECT, 0),
            cleanable: false,
            removable: false,
            disabled: false
        },
        {
            name: 'MultiTreeSelect',
            id: 'E2EMultiTreeSelectResetHeight',
            type: KbqPipeTypes.MultiTreeSelect,
            values: kbqBuildTree(DEV_DATA_OBJECT, 0),
            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
}
