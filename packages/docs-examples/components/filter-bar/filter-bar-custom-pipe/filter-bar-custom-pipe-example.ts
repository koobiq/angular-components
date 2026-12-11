import {
    type AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    computed,
    forwardRef,
    type OnInit,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { LuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { KbqButtonModule } from '@koobiq/components/button';
import { DateFormatter, PopUpPlacements } from '@koobiq/components/core';
import { KbqDividerModule } from '@koobiq/components/divider';
import {
    defaultFilterBarPipes,
    KBQ_FILTER_BAR_PIPES,
    KbqBasePipe,
    type KbqFilter,
    KbqFilterBarModule,
    KbqPipeButton,
    KbqPipeState,
    type KbqPipeTemplate,
    KbqPipeTypes
} from '@koobiq/components/filter-bar';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqPopoverModule, KbqPopoverTrigger } from '@koobiq/components/popover';
import { KbqTextareaModule } from '@koobiq/components/textarea';
import { KbqTitleModule } from '@koobiq/components/title';
import { injectLocalizedPeriods } from '../localized-periods';

@Component({
    selector: 'color-pipe',
    imports: [
        KbqButtonModule,
        KbqPopoverModule,
        KbqInputModule,
        KbqDividerModule,
        FormsModule,
        KbqTextareaModule,
        ReactiveFormsModule,
        KbqTitleModule,
        KbqPipeState,
        KbqPipeButton
    ],
    template: `
        <button
            kbq-button
            kbqPopover
            type="button"
            kbqPopoverClass="kbq-pipe__popover"
            [disabled]="data.disabled"
            [kbqPipeState]="data"
            [kbq-title]="pipeTooltip"
            [kbqPopoverArrow]="false"
            [kbqPopoverContent]="content"
            [kbqPopoverOffset]="4"
            [kbqPopoverPlacement]="placements.BottomLeft"
            [class]="{ 'kbq-active': popover().isOpen }"
        >
            <span #kbqTitleText class="kbq-pipe__name">{{ data.name }}</span>
            <span #kbqTitleText class="kbq-pipe__value" [class.kbq-pipe__value_empty]="!data.value">
                {{ data.value }}
            </span>
        </button>

        @if (showRemoveButton) {
            <kbq-pipe-button />
        }

        <ng-template #content>
            <input
                class="kbq-layout-margin-bottom-s"
                type="color"
                style="width:100%;"
                [formControl]="control"
                (keydown.enter)="popover().hide()"
            />
        </ng-template>

        <ng-template #pipeTooltip>
            <div class="kbq-pipe-tooltip__name kbq-text-compact">{{ data.name }}</div>
            <div class="kbq-pipe-tooltip__value kbq-text-compact">{{ data.value }}</div>
        </ng-template>
    `,
    styleUrl: '../../../../components/filter-bar/pipes/base-pipe.scss',
    providers: [
        {
            provide: KbqBasePipe,
            useExisting: forwardRef(() => ColorPipeComponent)
        }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class ColorPipeComponent extends KbqBasePipe<string | null> implements AfterViewInit, OnInit {
    readonly popover = viewChild.required(KbqPopoverTrigger);

    readonly placements = PopUpPlacements;
    control = new FormControl<typeof this.data.value>('');

    override get isEmpty(): boolean {
        return this.data.value === null || this.data.value === undefined;
    }

    override get showRemoveButton(): boolean {
        return this.data.removable || (this.data.cleanable && !this.isEmpty);
    }

    get disabled(): boolean {
        return !this.control.value;
    }

    ngOnInit(): void {
        this.control.setValue(this.data.value);
    }

    override ngAfterViewInit() {
        super.ngAfterViewInit();

        this.popover()
            .visibleChange.pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((visible) => {
                if (!visible) {
                    this.data.value = this.control.value;
                    this.filterBar?.onChangePipe.emit(this.data);
                }

                this.stateChanges.next();
            });
    }

    override open() {
        this.popover().show();
    }
}

/**
 * @title filter-bar-custom-pipe
 */
@Component({
    selector: 'filter-bar-custom-pipe-example',
    imports: [
        KbqFilterBarModule,
        LuxonDateModule
    ],
    template: `
        <kbq-filter-bar [pipeTemplates]="pipeTemplates()" [(filter)]="filter">
            @for (pipe of filter.pipes; track pipe) {
                <ng-container *kbqPipe="pipe" />
            }

            <kbq-pipe-add />

            @if (filter.pipes.length) {
                <kbq-filter-reset (onResetFilter)="filter.pipes = []" />
            }
        </kbq-filter-bar>
    `,
    providers: [
        DateFormatter,
        {
            provide: KBQ_FILTER_BAR_PIPES,
            useValue: new Map([...defaultFilterBarPipes, ['colorPipe', ColorPipeComponent]])
        }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FilterBarCustomPipeExample {
    filters: KbqFilter[] = [];
    filter: KbqFilter = {
        name: '',
        readonly: false,
        disabled: false,
        changed: true,
        saved: false,
        pipes: [
            {
                name: 'colorPipe',
                type: 'colorPipe',
                value: '#112233',

                cleanable: false,
                removable: true,
                disabled: false
            }
        ]
    };

    /** Period labels follow the active locale, so the templates are rebuilt whenever it changes. */
    protected readonly periods = injectLocalizedPeriods();
    readonly pipeTemplates = computed<KbqPipeTemplate[]>(() => [
        {
            name: 'colorPipe',
            type: 'colorPipe',

            cleanable: false,
            removable: true,
            disabled: false
        },
        {
            name: 'Date',
            type: KbqPipeTypes.Date,
            values: this.periods.date(),
            cleanable: false,
            removable: true,
            disabled: false
        },
        {
            name: 'Datetime',
            type: KbqPipeTypes.Datetime,
            values: this.periods.datetime(),
            cleanable: false,
            removable: true,
            disabled: false
        },
        {
            name: 'MultiSelect',
            type: KbqPipeTypes.MultiSelect,
            values: [
                { name: 'Option 1', id: '1' },
                { name: 'Option 2', id: '2' },
                { name: 'Option 3', id: '3' },
                { name: 'Option 4', id: '4' },
                { name: 'Option 5', id: '5' },
                { name: 'Option 6', id: '6' },
                { name: 'Option 7', id: '7' }
            ],
            cleanable: false,
            removable: true,
            disabled: false
        },
        {
            name: 'Select',
            type: KbqPipeTypes.Select,
            values: [
                { name: 'Option 1', id: '1' },
                { name: 'Option 2', id: '2' },
                { name: 'Option 3', id: '3' },
                { name: 'Option 4', id: '4' },
                { name: 'Option 5', id: '5' },
                { name: 'Option 6', id: '6' },
                { name: 'Option 7', id: '7' }
            ],

            cleanable: false,
            removable: true,
            disabled: false
        },
        {
            name: 'Text',
            type: KbqPipeTypes.Text,

            cleanable: false,
            removable: true,
            disabled: false
        }
    ]);
}
