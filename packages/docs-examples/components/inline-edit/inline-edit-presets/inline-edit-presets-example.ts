import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import type { DateTime } from 'luxon';
import { type Observable, of } from 'rxjs';
import { LuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { KbqAutocompleteModule, type KbqAutocompleteSelectedEvent } from '@koobiq/components/autocomplete';
import { DateAdapter, DateFormatter, KBQ_DATE_LOCALE, KbqOption } from '@koobiq/components/core';
import { KbqDatepickerModule } from '@koobiq/components/datepicker';
import { KbqDatetime } from '@koobiq/components/datetime';
import { KbqDd, KbqDl, KbqDt } from '@koobiq/components/dl';
import { type KbqFileItem, KbqSingleFileUploadComponent } from '@koobiq/components/file-upload';
import { KbqCleaner, KbqFieldset, KbqFieldsetItem, KbqFormField, KbqSuffix } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInlineEditModule } from '@koobiq/components/inline-edit';
import { KbqInput } from '@koobiq/components/input';
import { KbqSelect } from '@koobiq/components/select';
import { type KbqTagInputEvent, KbqTagsModule } from '@koobiq/components/tags';
import { KbqTextarea } from '@koobiq/components/textarea';
import { KbqTimeRangeModule, type KbqTimeRangeRange } from '@koobiq/components/time-range';
import { KbqTimepicker } from '@koobiq/components/timepicker';
import { KbqTimezoneModule, type KbqTimezoneZone } from '@koobiq/components/timezone';
import { FlatTreeControl, KbqTreeFlatDataSource, KbqTreeFlattener, KbqTreeModule } from '@koobiq/components/tree';
import { KbqTreeSelect } from '@koobiq/components/tree-select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const TAG_OPTIONS = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa'];

const TREE_SELECT_DATA = {
    docs: 'app',
    src: {
        cdk: {
            a11ly: {
                'aria describer': {
                    'aria-describer': 'ts',
                    'aria-reference': 'ts'
                },
                'focus monitor': {
                    'focus-monitor': 'ts'
                }
            }
        },
        documentation: {
            source: '',
            tools: ''
        },
        mosaic: {
            autocomplete: '',
            button: '',
            index: 'ts'
        }
    },
    scripts: {
        deploy: {
            'publish-docs': 'sh'
        }
    }
};

const TIMEZONES: KbqTimezoneZone[] = [
    {
        id: 'Europe/Kaliningrad',
        offset: '02:00:00',
        city: 'Kaliningrad',
        countryCode: 'RU',
        countryName: 'Russia',
        cities: ''
    },
    {
        id: 'Europe/Moscow',
        offset: '03:00:00',
        city: 'Moscow',
        countryCode: 'RU',
        countryName: 'Russia',
        cities: 'Saint Petersburg'
    }
];

/**
 * @title Inline edit presets
 */
@Component({
    selector: 'inline-edit-presets-example',
    imports: [
        ReactiveFormsModule,
        LuxonDateModule,
        KbqInlineEditModule,
        KbqFormField,
        KbqSuffix,
        KbqCleaner,
        KbqInput,
        KbqTextarea,
        KbqSelect,
        KbqOption,
        KbqDatepickerModule,
        KbqTimepicker,
        KbqDl,
        KbqDt,
        KbqDd,
        KbqTreeModule,
        KbqTreeSelect,
        KbqTimezoneModule,
        KbqTagsModule,
        KbqAutocompleteModule,
        KbqIconModule,
        KbqTimeRangeModule,
        KbqFieldset,
        KbqFieldsetItem,
        KbqDatetime,
        KbqSingleFileUploadComponent
    ],
    template: `
        <form [formGroup]="form">
            <kbq-dl>
                <kbq-dt>{{ t().text }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <input kbqInput kbqInlineEditText [formControl]="form.controls.text" />
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt class="example-presets__textarea-label">{{ t().textarea }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit showActions>
                        <kbq-form-field>
                            <textarea
                                kbqTextarea
                                kbqInlineEditTextarea
                                [formControl]="form.controls.textarea"
                            ></textarea>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().select }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <kbq-select kbqInlineEditSelect [formControl]="form.controls.select">
                                <kbq-option value="editor">{{ t().editor }}</kbq-option>
                                <kbq-option value="reader">{{ t().reader }}</kbq-option>
                            </kbq-select>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().multiple }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <kbq-select kbqInlineEditSelect multiple [formControl]="form.controls.multiple">
                                <kbq-cleaner />
                                @for (option of roleOptions(); track option.value) {
                                    <kbq-option [value]="option.value">{{ option.label }}</kbq-option>
                                }
                            </kbq-select>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().date }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <input kbqInlineEditDate [formControl]="form.controls.date" [kbqDatepicker]="dayPicker" />
                            <kbq-datepicker-toggle-icon kbqSuffix [for]="dayPicker" />
                            <kbq-datepicker #dayPicker />
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().dateTime }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <ng-container kbqInlineEditDateTime>
                            <kbq-fieldset class="example-presets__datetime-fieldset">
                                <kbq-form-field kbqFieldsetItem class="kbq-inline-edit-datetime__date">
                                    <input [formControl]="form.controls.whenDate" [kbqDatepicker]="whenPicker" />
                                    <kbq-datepicker-toggle-icon kbqSuffix [for]="whenPicker" />
                                    <kbq-datepicker #whenPicker />
                                </kbq-form-field>
                                <kbq-form-field kbqFieldsetItem class="kbq-inline-edit-datetime__time">
                                    <input kbqTimepicker [formControl]="form.controls.whenTime" />
                                </kbq-form-field>
                            </kbq-fieldset>
                        </ng-container>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().dateTimeCombined }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <kbq-datetime
                                #combinedDatetime
                                kbqInlineEditDatetime
                                [formControl]="form.controls.dateTimeCombined"
                            />
                            <kbq-datepicker-toggle-icon kbqSuffix [for]="combinedDatetime.datepicker()" />
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().treeSelect }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <kbq-tree-select kbqInlineEditTreeSelect [formControl]="form.controls.treeSelect">
                                <kbq-tree-selection [dataSource]="treeData" [treeControl]="treeControl">
                                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                                        {{ treeControl.getViewValue(node) }}
                                    </kbq-tree-option>

                                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasTreeChild" kbqTreeNodePadding>
                                        <i
                                            kbq-icon="kbq-chevron-down-s_16"
                                            kbqTreeNodeToggle
                                            [style.transform]="treeControl.isExpanded(node) ? '' : 'rotate(-90deg)'"
                                        ></i>
                                        {{ treeControl.getViewValue(node) }}
                                    </kbq-tree-option>
                                </kbq-tree-selection>
                            </kbq-tree-select>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().treeSelectMultiple }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <kbq-tree-select
                                multiple
                                kbqInlineEditTreeSelect
                                [formControl]="form.controls.treeSelectMultiple"
                            >
                                <kbq-cleaner />
                                <kbq-tree-selection [dataSource]="treeData" [treeControl]="treeControl">
                                    <kbq-tree-option *kbqTreeNodeDef="let node" kbqTreeNodePadding>
                                        {{ treeControl.getViewValue(node) }}
                                    </kbq-tree-option>

                                    <kbq-tree-option *kbqTreeNodeDef="let node; when: hasTreeChild" kbqTreeNodePadding>
                                        <i
                                            kbq-icon="kbq-chevron-down-s_16"
                                            kbqTreeNodeToggle
                                            [style.transform]="treeControl.isExpanded(node) ? '' : 'rotate(-90deg)'"
                                        ></i>
                                        {{ treeControl.getViewValue(node) }}
                                    </kbq-tree-option>
                                </kbq-tree-selection>
                            </kbq-tree-select>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().timezone }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <kbq-timezone-select kbqInlineEditTimezone [formControl]="form.controls.timezone">
                                @for (zone of timezones; track zone.id) {
                                    <kbq-timezone-option [timezone]="zone" />
                                }
                            </kbq-timezone-select>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().tags }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <kbq-tag-list #tagList="kbqTagList" kbqInlineEditTagList [formControl]="form.controls.tags">
                                @for (tag of form.controls.tags.value; track tag) {
                                    <kbq-tag [value]="tag" (removed)="removeTag(form.controls.tags, tag)">
                                        {{ tag }}
                                        <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
                                    </kbq-tag>
                                }

                                <input
                                    kbqInput
                                    [kbqTagInputFor]="tagList"
                                    (kbqTagInputTokenEnd)="addTag(form.controls.tags, $event)"
                                />

                                <kbq-cleaner />
                            </kbq-tag-list>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().tagAutocomplete }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <kbq-tag-list
                                #suggestedTags="kbqTagList"
                                kbqInlineEditTagList
                                [formControl]="form.controls.tagAutocomplete"
                            >
                                @for (tag of form.controls.tagAutocomplete.value; track tag) {
                                    <kbq-tag [value]="tag" (removed)="removeTag(form.controls.tagAutocomplete, tag)">
                                        {{ tag }}
                                        <i kbq-icon-button="kbq-xmark-s_16" kbqTagRemove></i>
                                    </kbq-tag>
                                }

                                <input
                                    #tagInput
                                    kbqInput
                                    [kbqTagInputFor]="suggestedTags"
                                    [kbqAutocomplete]="tagAutocomplete"
                                    (kbqTagInputTokenEnd)="addTag(form.controls.tagAutocomplete, $event)"
                                />

                                <kbq-cleaner />
                            </kbq-tag-list>

                            <kbq-autocomplete
                                #tagAutocomplete="kbqAutocomplete"
                                (optionSelected)="addSuggestedTag($event, tagInput)"
                            >
                                @for (option of tagOptions; track option) {
                                    <kbq-option [value]="option">{{ option }}</kbq-option>
                                }
                            </kbq-autocomplete>
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().time }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-form-field>
                            <input kbqTimepicker kbqInlineEditTimepicker [formControl]="form.controls.time" />
                        </kbq-form-field>
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().timeRange }}</kbq-dt>
                <kbq-dd>
                    <ng-template #timeRangeTitle let-context>
                        <kbq-form-field>
                            <kbq-time-range-title-as-control>
                                {{ context.formattedDate }}
                            </kbq-time-range-title-as-control>
                            <i kbq-icon="kbq-chevron-down-s_16" kbqSuffix color="contrast-fade"></i>
                        </kbq-form-field>
                    </ng-template>

                    <kbq-inline-edit>
                        <kbq-time-range
                            kbqInlineEditTimeRange
                            [arrow]="false"
                            [titleTemplate]="timeRangeTitle"
                            [formControl]="form.controls.timeRange"
                        />
                    </kbq-inline-edit>
                </kbq-dd>

                <kbq-dt>{{ t().file }}</kbq-dt>
                <kbq-dd>
                    <kbq-inline-edit>
                        <kbq-single-file-upload kbqInlineEditFile [formControl]="form.controls.file">
                            <i kbq-icon="kbq-file-o_16"></i>
                        </kbq-single-file-upload>
                    </kbq-inline-edit>
                </kbq-dd>
            </kbq-dl>
        </form>
    `,
    styles: `
        .kbq-dt {
            width: 200px;
            display: inline-flex;
            align-items: center;
        }

        .kbq-dl {
            grid-template-columns: 200px minmax(0, 1fr);
            --kbq-description-list-size-horizontal-gap-vertical: var(--kbq-size-3xs);
        }

        .example-presets__textarea-label {
            padding-top: var(--kbq-size-xs);
            align-items: flex-start;
        }

        .example-presets__datetime-fieldset {
            width: 100%;
        }
    `,
    providers: [
        { provide: DateFormatter, deps: [DateAdapter, KBQ_DATE_LOCALE] }
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class InlineEditPresetsExample {
    private readonly adapter = inject<DateAdapter<DateTime>>(DateAdapter);

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly roleOptions = computed(() => {
        const t = this.t();

        return [
            { value: 'editor', label: t.editor },
            { value: 'reader', label: t.reader },
            { value: 'admin', label: t.admin },
            { value: 'owner', label: t.owner },
            { value: 'maintainer', label: t.maintainer },
            { value: 'developer', label: t.developer },
            { value: 'designer', label: t.designer },
            { value: 'analyst', label: t.analyst },
            { value: 'reviewer', label: t.reviewer },
            { value: 'guest', label: t.guest }
        ];
    });
    protected readonly timezones = TIMEZONES;
    protected readonly tagOptions = TAG_OPTIONS;
    protected readonly treeControl = new FlatTreeControl<FileFlatNode>(getLevel, isExpandable, getValue, getValue);
    protected readonly treeData = new KbqTreeFlatDataSource(
        this.treeControl,
        new KbqTreeFlattener(transformer, getLevel, isExpandable, getChildren)
    );
    protected readonly form = new FormGroup({
        text: new FormControl('Spain'),
        textarea: new FormControl(''),
        select: new FormControl('editor'),
        multiple: new FormControl<string[]>(['reader']),
        date: new FormControl<DateTime | null>(null),
        whenDate: new FormControl<DateTime | null>(null),
        whenTime: new FormControl<DateTime | null>(null),
        dateTimeCombined: new FormControl<DateTime | null>(null),
        treeSelect: new FormControl<string | null>('focus-monitor'),
        treeSelectMultiple: new FormControl<string[]>(['aria-describer', 'focus-monitor'], { nonNullable: true }),
        timezone: new FormControl('Europe/Moscow'),
        tags: new FormControl<string[]>(['Alpha'], { nonNullable: true }),
        tagAutocomplete: new FormControl<string[]>(['Beta'], { nonNullable: true }),
        time: new FormControl<DateTime | null>(null),
        timeRange: new FormControl<KbqTimeRangeRange>({ type: 'allTime' }, { nonNullable: true }),
        file: new FormControl<KbqFileItem | null>(null)
    });

    constructor() {
        const when = this.adapter.createDateTime(2026, 5, 15, 14, 30, 0, 0);

        this.treeData.data = buildFileTree(TREE_SELECT_DATA, 0);
        this.form.controls.textarea.setValue(this.t().textareaValue);
        this.form.controls.date.setValue(this.adapter.createDate(2026, 5, 15));
        this.form.controls.whenDate.setValue(when);
        this.form.controls.whenTime.setValue(when);
        this.form.controls.dateTimeCombined.setValue(when);
        this.form.controls.time.setValue(when);
    }

    protected readonly hasTreeChild = (_: number, node: FileFlatNode) => node.expandable;

    protected addTag(control: FormControl<string[]>, { value, input }: KbqTagInputEvent): void {
        const next = value?.trim();

        if (next && !control.value.includes(next)) {
            control.setValue([...control.value, next]);
        }

        input.value = '';
    }

    protected addSuggestedTag({ option }: KbqAutocompleteSelectedEvent, input: HTMLInputElement): void {
        const control = this.form.controls.tagAutocomplete;
        const value = option.value;

        if (typeof value === 'string' && !control.value.includes(value)) {
            control.setValue([...control.value, value]);
        }

        input.value = '';
        option.deselect();
    }

    protected removeTag(control: FormControl<string[]>, tag: string): void {
        control.setValue(control.value.filter((item) => item !== tag));
    }
}

class FileNode {
    children?: FileNode[];
    name = '';
    type: unknown;
}

class FileFlatNode {
    name = '';
    type: unknown;
    level = 0;
    expandable = false;
    parent: FileFlatNode | null = null;
}

function buildFileTree(value: Record<string, unknown>, level: number): FileNode[] {
    const data: FileNode[] = [];

    for (const key of Object.keys(value)) {
        const node = new FileNode();

        node.name = key;

        const child = value[key];

        if (child !== null && typeof child === 'object') {
            node.children = buildFileTree(child as Record<string, unknown>, level + 1);
        } else {
            node.type = child;
        }

        data.push(node);
    }

    return data;
}

const getLevel = (node: FileFlatNode): number => node.level;

const isExpandable = (node: FileFlatNode): boolean => node.expandable;

const getValue = (node: FileFlatNode): string => node.name;

const getChildren = (node: FileNode): Observable<FileNode[]> => of(node.children ?? []);

const transformer = (node: FileNode, level: number, parent: FileFlatNode | null): FileFlatNode => {
    const flatNode = new FileFlatNode();

    flatNode.name = node.name;
    flatNode.parent = parent;
    flatNode.type = node.type;
    flatNode.level = level;
    flatNode.expandable = !!node.children?.length;

    return flatNode;
};
