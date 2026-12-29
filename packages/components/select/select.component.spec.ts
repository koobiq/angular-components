import { FocusMonitor, InputModalityDetector } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import {
    A,
    DOWN_ARROW,
    END,
    ENTER,
    ESCAPE,
    HOME,
    LEFT_ARROW,
    RIGHT_ARROW,
    SPACE,
    TAB,
    UP_ARROW
} from '@angular/cdk/keycodes';
import { CloseScrollStrategy, Overlay, OverlayContainer, ScrollDispatcher } from '@angular/cdk/overlay';
import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { AsyncPipe } from '@angular/common';
import {
    type AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    type DebugElement,
    DOCUMENT,
    effect,
    getDebugNode,
    inject as inject_1,
    type OnInit,
    signal,
    type TemplateRef,
    type Type,
    viewChild,
    viewChildren,
    ViewEncapsulation
} from '@angular/core';
import { type ComponentFixture, inject, TestBed } from '@angular/core/testing';
import {
    type AsyncValidatorFn,
    type ControlValueAccessor,
    FormControl,
    type FormControlStatus,
    FormGroup,
    FormGroupDirective,
    FormsModule,
    NG_VALUE_ACCESSOR,
    ReactiveFormsModule,
    UntypedFormControl,
    UntypedFormGroup,
    type ValidationErrors,
    Validators
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import { map, merge, type Observable, of, Subject, type Subscription, take, timer } from 'rxjs';
import type { MockInstance } from 'vitest';
import {
    createKeyboardEvent,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    ErrorStateMatcher,
    getKbqSelectDynamicMultipleError,
    getKbqSelectNonArrayValueError,
    getKbqSelectNonFunctionValueError,
    KBQ_LOCALE_SERVICE,
    KBQ_SELECT_SCROLL_STRATEGY,
    KbqComponentColors,
    kbqErrorStateMatcherProvider,
    type KbqLocaleService,
    KbqLocaleServiceModule,
    KbqOption,
    type KbqOptionBase,
    KbqOptionSelectionChange,
    KbqOverlayLayer,
    type KbqPanelMaxHeight,
    type KbqPanelWidth,
    type KbqPartialLocaleData,
    KbqRepositionScrollStrategy,
    KbqTestIdPrefix,
    KbqVirtualOption,
    ruRULocaleData,
    ShowOnControlDirtyErrorStateMatcher,
    ShowOnFormSubmitErrorStateMatcher,
    wrappedErrorMessage
} from '@koobiq/components/core';
import { KbqCleaner, KbqFormField, KbqFormFieldControl, KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqTagsModule } from '@koobiq/components/tags';
import { KbqSelectHiddenItemsMeasurer } from './hidden-items-measurer';
import { delayBeforeDisplayingResultWithoutOptions, KbqSelect, kbqSelectOptionsProvider } from './select.component';
import { KbqSelectModule } from './select.module';
import { KbqOptionTooltip } from './select-option.directive';

const createComponent = <T>(component: Type<T>, providers: any[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({ imports: [component], providers }).compileComponents();
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

const getSubmitButton = (fixture: ComponentFixture<unknown>): HTMLButtonElement =>
    fixture.debugElement.query(By.css('button[type="submit"]')).nativeElement;

const customErrorStateMatcher: ErrorStateMatcher = {
    isErrorState: (control) => !!control?.untouched
};

const getSelectElement = (fixture: ComponentFixture<unknown>): HTMLElement =>
    fixture.debugElement.query(By.directive(KbqSelect)).nativeElement;

const getSelectDebugElement = (debugElement: DebugElement): DebugElement => debugElement.query(By.directive(KbqSelect));

function getFormFieldDebugElement<T>(fixture: ComponentFixture<T>): DebugElement {
    return fixture.debugElement.query(By.css('.kbq-form-field'));
}

function getSelectTriggerDebugElement<T>(fixture: ComponentFixture<T>): DebugElement {
    return fixture.debugElement.query(By.css('.kbq-select__trigger'));
}

const ASYNC_VALIDATOR_TIMER_DUE = 1000;

const getAsyncValidator =
    (valid: boolean = true): AsyncValidatorFn =>
    (): Observable<ValidationErrors | null> =>
        timer(ASYNC_VALIDATOR_TIMER_DUE).pipe(map(() => (!valid ? { test: { actual: valid } } : null)));

/** Finish initializing the virtual scroll component at the beginning of a test. */
async function finishInit(fixture: ComponentFixture<any>) {
    // On the first cycle we render and measure the viewport.
    fixture.autoDetectChanges();
    await vi.runOnlyPendingTimersAsync();

    // On the second cycle we render the items.
    fixture.autoDetectChanges();
    await vi.runOnlyPendingTimersAsync();

    // Flush the initial fake scroll event.
    await vi.runOnlyPendingTimersAsync();
    fixture.autoDetectChanges();
}

/**
 * Gives the hidden-items algorithm a layout to measure.
 *
 * JSDOM computes none, and the algorithm reads `offsetTop`, `offsetHeight`, `getBoundingClientRect()`
 * and `getComputedStyle()` on the tag clones and on the matcher list. The stubs model a single line:
 * the first tag of a container fits on it, every following one wraps, a tag is 60px wide, the matcher
 * list 100px and the counter 20px. The algorithm then consistently reports `selected.length - 1`
 * hidden items.
 * @returns Callback restoring every patched primitive.
 */
function stubTagLayout(): () => void {
    const restore: Array<() => void> = [];

    const patchProto = (proto: any, prop: string, getter: (this: HTMLElement) => any) => {
        const original = Object.getOwnPropertyDescriptor(proto, prop);

        Object.defineProperty(proto, prop, { configurable: true, get: getter });
        restore.push(() => {
            if (original) {
                Object.defineProperty(proto, prop, original);
            } else {
                Reflect.deleteProperty(proto, prop);
            }
        });
    };

    patchProto(HTMLElement.prototype, 'offsetHeight', function () {
        return this.tagName === 'KBQ-TAG' ? 16 : 0;
    });
    patchProto(HTMLElement.prototype, 'offsetTop', function () {
        if (this.tagName !== 'KBQ-TAG' || !this.parentElement) return 0;
        const tags = this.parentElement.querySelectorAll('kbq-tag');

        return Array.from(tags).indexOf(this) === 0 ? 0 : 20;
    });

    const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
    const stubRect = (width: number): DOMRect =>
        ({
            width,
            height: 16,
            top: 0,
            left: 0,
            right: width,
            bottom: 16,
            x: 0,
            y: 0,
            toJSON: () => ({})
        }) as DOMRect;

    HTMLElement.prototype.getBoundingClientRect = function () {
        if (this.tagName === 'KBQ-TAG') return stubRect(60);
        if (this.classList?.contains('kbq-select__match-list')) return stubRect(100);
        if (this.classList?.contains('kbq-select__match-hidden-text')) return stubRect(20);

        return originalGetBoundingClientRect.call(this);
    };

    restore.push(() => {
        HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
    });

    const originalGetComputedStyle = window.getComputedStyle;

    (window as any).getComputedStyle = function (el: Element, ...rest: any[]) {
        const style = originalGetComputedStyle.call(this, el as HTMLElement, ...rest);

        if ((el as HTMLElement).tagName === 'KBQ-TAG') {
            return new Proxy(style, {
                get(target, prop) {
                    if (prop === 'width') return '60px';
                    if (prop === 'marginLeft' || prop === 'marginRight') return '0px';

                    return Reflect.get(target, prop);
                }
            });
        }

        return style;
    };

    restore.push(() => {
        (window as any).getComputedStyle = originalGetComputedStyle;
    });

    return () => {
        while (restore.length) restore.pop()!();
    };
}

const OPTIONS = [
    'Abakan',
    'Almetyevsk',
    'Anadyr',
    'Anapa',
    'Arkhangelsk',
    'Astrakhan',
    'Barnaul',
    'Belgorod',
    'Beslan',
    'Biysk',
    'Birobidzhan',
    'Blagoveshchensk',
    'Bologoye',
    'Bryansk',
    'Veliky Novgorod',
    'Veliky Ustyug',
    'Vladivostok',
    'Vladikavkaz',
    'Vladimir',
    'Volgograd',
    'Vologda',
    'Vorkuta',
    'Voronezh',
    'Gatchina',
    'Gdov',
    'Gelendzhik',
    'Gorno-Altaysk',
    'Grozny',
    'Gudermes',
    'Gus-Khrustalny',
    'Dzerzhinsk',
    'Dmitrov',
    'Dubna',
    'Yeysk',
    'Yekaterinburg',
    'Yelabuga',
    'Yelets',
    'Yessentuki',
    'Zlatoust',
    'Ivanovo',
    'Izhevsk',
    'Irkutsk',
    'Yoshkar-Ola',
    'Kazan',
    'Kaliningrad',
    'Kaluga',
    'Kemerovo',
    'Kislovodsk',
    'Komsomolsk-on-Amur',
    'Kotlas',
    'Krasnodar',
    'Krasnoyarsk',
    'Kurgan',
    'Kursk',
    'Kyzyl',
    'Leninogorsk',
    'Lensk',
    'Lipetsk',
    'Luga',
    'Lyuban',
    'Lyubertsy',
    'Magadan',
    'Maykop',
    'Makhachkala',
    'Miass',
    'Mineralnye Vody',
    'Mirny',
    'Moscow',
    'Murmansk',
    'Murom',
    'Mytishchi',
    'Naberezhnye Chelny',
    'Nadym',
    'Nalchik',
    'Nazran',
    'Naryan-Mar',
    'Nakhodka',
    'Nizhnevartovsk',
    'Nizhnekamsk',
    'Nizhny Novgorod',
    'Nizhny Tagil',
    'Novokuznetsk',
    'Novosibirsk',
    'Novy Urengoy',
    'Norilsk',
    'Obninsk',
    'Oktyabrsky',
    'Omsk',
    'Orenburg',
    'Orekhovo-Zuyevo',
    'Oryol',
    'Penza',
    'Perm',
    'Petrozavodsk',
    'Petropavlovsk-Kamchatsky',
    'Podolsk',
    'Pskov',
    'Pyatigorsk',
    'Rostov-on-Don',
    'Rybinsk',
    'Ryazan',
    'Salekhard',
    'Samara',
    'Saint Petersburg',
    'Saransk',
    'Saratov',
    'Severodvinsk',
    'Smolensk',
    'Sol-Iletsk',
    'Sochi',
    'Stavropol',
    'Surgut',
    'Syktyvkar',
    'Tambov',
    'Tver',
    'Tobolsk',
    'Tolyatti',
    'Tomsk',
    'Tuapse',
    'Tula',
    'Tynda',
    'Tyumen',
    'Ulan-Ude',
    'Ulyanovsk',
    'Ufa',
    'Khabarovsk',
    'Khanty-Mansiysk',
    'Chebarkul',
    'Cheboksary',
    'Chelyabinsk',
    'Cherepovets',
    'Cherkessk',
    'Chistopol',
    'Chita',
    'Shadrinsk',
    'Shatura',
    'Shuya',
    'Elista',
    'Engels',
    'Yuzhno-Sakhalinsk',
    'Yakutsk',
    'Yaroslavl'
];

@Component({
    selector: 'basic-select',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule,
        KbqIconModule,
        KbqTagsModule
    ],
    template: `
        <div [style.height.px]="heightAbove"></div>
        <kbq-form-field>
            <kbq-select
                placeholder="Food"
                [formControl]="control"
                [required]="isRequired"
                [tabIndex]="tabIndexOverride"
                [panelClass]="panelClass"
            >
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value" [disabled]="food.disabled">
                        {{ food.viewValue }}
                    </kbq-option>
                }
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>

                <kbq-cleaner />
            </kbq-select>
        </kbq-form-field>
        <div [style.height.px]="heightBelow"></div>
    `
})
class BasicSelect {
    readonly select = viewChild.required(KbqSelect);
    readonly options = viewChildren(KbqOption);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos', disabled: true },
        { value: 'sandwich-3', viewValue: 'Sandwich' },
        { value: 'chips-4', viewValue: 'Chips' },
        { value: 'eggs-5', viewValue: 'Eggs' },
        { value: 'pasta-6', viewValue: 'Pasta' },
        { value: 'sushi-7', viewValue: 'Sushi' }
    ];
    control = new UntypedFormControl();
    isRequired: boolean;
    heightAbove = 0;
    heightBelow = 0;
    tabIndexOverride: number = 0;
    panelClass = ['custom-one', 'custom-two'];
}

@Component({
    selector: 'select-with-custom-id',
    imports: [KbqSelectModule],
    template: `
        <kbq-select [id]="id()">
            <kbq-option value="steak-0">Steak</kbq-option>
        </kbq-select>
    `
})
class SelectWithCustomId {
    readonly select = viewChild.required(KbqSelect);

    readonly id = signal<string | undefined>(undefined);
}

@Component({
    selector: 'basic-events',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule,
        KbqIconModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select
                (openedChange)="openedChangeListener($event)"
                (opened)="openedListener()"
                (closed)="closedListener()"
            >
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value" [disabled]="food.disabled">
                        {{ food.viewValue }}
                    </kbq-option>
                }
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class BasicEvents {
    readonly select = viewChild.required(KbqSelect);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos', disabled: true },
        { value: 'sandwich-3', viewValue: 'Sandwich' },
        { value: 'chips-4', viewValue: 'Chips' },
        { value: 'eggs-5', viewValue: 'Eggs' },
        { value: 'pasta-6', viewValue: 'Pasta' },
        { value: 'sushi-7', viewValue: 'Sushi' }
    ];
    openedChangeListener = vi.fn();
    openedListener = vi.fn();
    closedListener = vi.fn();
}

@Component({
    selector: 'many-selects',
    imports: [
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="First">
                <kbq-option value="one">one</kbq-option>
                <kbq-option value="two">two</kbq-option>
            </kbq-select>
        </kbq-form-field>
        <kbq-form-field>
            <kbq-select placeholder="Second">
                <kbq-option value="three">three</kbq-option>
                <kbq-option value="four">four</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class ManySelects {}

@Component({
    selector: 'select-with-change-event',
    imports: [
        KbqSelectModule,
        KbqIconModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select (selectionChange)="changeListener($event)">
                @for (food of foods; track food) {
                    <kbq-option [value]="food">
                        {{ food }}
                    </kbq-option>
                }
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithChangeEvent {
    foods: string[] = [
        'steak-0',
        'pizza-1',
        'tacos-2',
        'sandwich-3',
        'chips-4',
        'eggs-5',
        'pasta-6',
        'sushi-7'
    ];
    changeListener = vi.fn();
}

@Component({
    selector: 'select-with-search',
    imports: [
        KbqSelectModule,
        KbqInputModule,
        ReactiveFormsModule,
        KbqIconModule,
        KbqTagsModule,
        AsyncPipe
    ],
    template: `
        <kbq-form-field>
            <kbq-select #select [searchMinOptionsThreshold]="minOptionsThreshold">
                <kbq-form-field kbqSelectSearch>
                    <input kbqInput type="text" [formControl]="searchCtrl" />
                </kbq-form-field>

                @for (option of options$ | async; track option) {
                    <kbq-option [value]="option">
                        {{ option }}
                    </kbq-option>
                }
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithSearch implements OnInit {
    readonly select = viewChild.required(KbqSelect);

    private options: string[] = OPTIONS;

    searchCtrl: UntypedFormControl = new UntypedFormControl();
    options$: Observable<string[]>;
    minOptionsThreshold: number;

    ngOnInit(): void {
        this.options$ = merge(
            of(OPTIONS),
            this.searchCtrl.valueChanges.pipe(map((value) => this.getFilteredOptions(value)))
        );
    }

    private getFilteredOptions(value: string | null): string[] {
        return value
            ? this.options.filter((option) => option.toLowerCase().includes(value.toLowerCase()))
            : this.options;
    }
}

@Component({
    selector: 'multiple-select-with-search',
    imports: [
        KbqSelectModule,
        KbqInputModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select #select multiple>
                <kbq-form-field kbqSelectSearch>
                    <input class="search-input" kbqInput type="text" [formControl]="searchCtrl" />
                </kbq-form-field>

                @for (option of options; track option) {
                    <kbq-option [value]="option">{{ option }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class MultipleSelectWithSearch {
    readonly select = viewChild.required(KbqSelect);

    searchCtrl: UntypedFormControl = new UntypedFormControl();
    options: string[] = ['One', 'Two', 'Three', 'Four'];
}

@Component({
    selector: 'multi-select-with-select-all',
    imports: [
        KbqSelectModule,
        KbqInputModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select #select [formControl]="control" [multiple]="multiple" [selectAll]="selectAll">
                <kbq-form-field kbqSelectSearch>
                    <input class="search-input" kbqInput type="text" [formControl]="searchCtrl" />
                </kbq-form-field>

                <div kbq-select-search-empty-result>Nothing found</div>

                @for (option of filteredOptions; track option) {
                    <kbq-option [value]="option" [disabled]="disabledOptions.includes(option)">{{ option }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectWithSelectAll {
    readonly select = viewChild.required(KbqSelect);

    /** Only the projected options — the built-in row lives in the select's own view. */
    readonly options = viewChildren(KbqOption);

    multiple = true;
    selectAll = true;
    disabledOptions: string[] = [];
    control: UntypedFormControl = new UntypedFormControl();
    searchCtrl: UntypedFormControl = new UntypedFormControl();
    allOptions: string[] = ['One', 'Two', 'Three', 'Four'];

    get filteredOptions(): string[] {
        const query = this.searchCtrl.value;

        return query
            ? this.allOptions.filter((option) => option.toLowerCase().includes(query.toLowerCase()))
            : this.allOptions;
    }
}

@Component({
    selector: 'custom-select-accessor',
    imports: [
        KbqFormField,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select />
        </kbq-form-field>
    `,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: CustomSelectAccessor,
            multi: true
        }
    ]
})
class CustomSelectAccessor implements ControlValueAccessor {
    readonly select = viewChild.required(KbqSelect);

    writeValue: (value?: any) => void = () => {};

    registerOnChange: (changeFn?: (value: any) => void) => void = () => {};

    registerOnTouched: (touchedFn?: () => void) => void = () => {};
}

@Component({
    selector: 'comp-with-custom-select',
    imports: [
        CustomSelectAccessor,
        ReactiveFormsModule
    ],
    template: '<custom-select-accessor [formControl]="ctrl" />',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: CustomSelectAccessor,
            multi: true
        }
    ]
})
class CompWithCustomSelect {
    readonly customAccessor = viewChild.required(CustomSelectAccessor);

    ctrl = new UntypedFormControl('initial value');
}

@Component({
    selector: 'throws-error-on-init',
    template: ''
})
class ThrowsErrorOnInit implements OnInit {
    ngOnInit() {
        throw Error('Oh no!');
    }
}

@Component({
    selector: 'select-infinite-loop',
    imports: [
        KbqSelectModule,
        ThrowsErrorOnInit,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select [(ngModel)]="value" />
        </kbq-form-field>
        <throws-error-on-init />
    `
})
class SelectWithErrorSibling {
    value: string;
}

@Component({
    selector: 'basic-select-on-push',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Food" [formControl]="control">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class BasicSelectOnPush {
    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' }
    ];
    control = new UntypedFormControl();
}

@Component({
    selector: 'basic-select-on-push-preselected',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Food" [formControl]="control">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class BasicSelectOnPushPreselected {
    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' }
    ];
    control = new UntypedFormControl('pizza-1');
}

@Component({
    selector: 'multi-select',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule,
        KbqIconModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select
                placeholder="Food"
                [multiple]="multiple"
                [formControl]="control"
                [sortComparator]="sortComparator"
                [selectAllToggle]="selectAllToggle"
                [selectAllHandler]="selectAllHandler"
            >
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value" [disabled]="!!food.disabled">
                        {{ food.viewValue }}
                    </kbq-option>
                }
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelect {
    readonly select = viewChild.required(KbqSelect);
    readonly options = viewChildren(KbqOption);

    multiple = true;
    selectAllToggle: boolean = false;
    selectAllHandler: ((event: KeyboardEvent, select: KbqSelect) => void) | undefined;
    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' },
        { value: 'sandwich-3', viewValue: 'Sandwich' },
        { value: 'chips-4', viewValue: 'Chips' },
        { value: 'eggs-5', viewValue: 'Eggs' },
        { value: 'pasta-6', viewValue: 'Pasta' },
        { value: 'sushi-7', viewValue: 'Sushi' }
    ];
    control = new UntypedFormControl();
    sortComparator: (a: KbqOption, b: KbqOption, options: KbqOption[]) => number;
}

@Component({
    selector: 'multi-select-with-non-selectable-option',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select multiple placeholder="Food" [formControl]="control">
                <kbq-option [selectable]="false">Select all</kbq-option>
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectWithNonSelectableOption {
    readonly select = viewChild.required(KbqSelect);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' }
    ];
    control = new UntypedFormControl();
}

@Component({
    selector: 'multi-select-narrow',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule,
        KbqIconModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select
                multiple
                placeholder="Food"
                style="width: 100px;"
                [formControl]="control"
                [sortComparator]="sortComparator"
            >
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value" [disabled]="!!food.disabled">
                        {{ food.viewValue }}
                    </kbq-option>
                }
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectNarrow {
    readonly select = viewChild.required(KbqSelect);
    readonly options = viewChildren(KbqOption);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' },
        { value: 'sandwich-3', viewValue: 'Sandwich' },
        { value: 'chips-4', viewValue: 'Chips' },
        { value: 'eggs-5', viewValue: 'Eggs' },
        { value: 'pasta-6', viewValue: 'Pasta' },
        { value: 'sushi-7', viewValue: 'Sushi' }
    ];
    control = new UntypedFormControl();
    sortComparator: (a: KbqOption, b: KbqOption, options: KbqOption[]) => number;
}

@Component({
    selector: 'select-early-sibling-access',
    imports: [
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select #select="kbqSelect" />
        </kbq-form-field>
        @if (select.selected) {
            <div></div>
        }
    `
})
class SelectEarlyAccessSibling {}

@Component({
    selector: 'basic-select-with-theming',
    imports: [
        KbqSelectModule
    ],
    template: `
        <kbq-form-field [color]="theme">
            <kbq-select placeholder="Food">
                <kbq-option value="steak - 0">Steak</kbq-option>
                <kbq-option value="pizza - 1">Pizza</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class BasicSelectWithTheming {
    readonly select = viewChild.required(KbqSelect);

    theme: KbqComponentColors;
}

@Component({
    selector: 'reset-values-select',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Food" [formControl]="control">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
                <kbq-option>None</kbq-option>
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class ResetValuesSelect {
    readonly select = viewChild.required(KbqSelect);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' },
        { value: false, viewValue: 'Falsy' },
        { viewValue: 'Undefined' },
        { value: null, viewValue: 'Null' }
    ];
    control = new UntypedFormControl();
}

@Component({
    imports: [
        KbqSelectModule,
        ReactiveFormsModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select [formControl]="control">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }

                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class FalsyValueSelect {
    readonly options = viewChildren(KbqOption);

    foods: any[] = [
        { value: 0, viewValue: 'Steak' },
        { value: 1, viewValue: 'Pizza' }
    ];
    control = new UntypedFormControl();
}

@Component({
    selector: 'select-with-groups',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Pokemon" [formControl]="control">
                @for (group of pokemonTypes; track group) {
                    <kbq-optgroup [label]="group.name" [disabled]="group.disabled">
                        @for (pokemon of group.pokemon; track pokemon) {
                            <kbq-option [value]="pokemon.value">
                                {{ pokemon.viewValue }}
                            </kbq-option>
                        }
                    </kbq-optgroup>
                }
                <kbq-option value="mime - 11">Mr. Mime</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithGroups {
    readonly select = viewChild.required(KbqSelect);
    readonly options = viewChildren(KbqOption);

    control = new UntypedFormControl();
    pokemonTypes = [
        {
            name: 'Grass',
            pokemon: [
                { value: 'bulbasaur-0', viewValue: 'Bulbasaur' },
                { value: 'oddish-1', viewValue: 'Oddish' },
                { value: 'bellsprout-2', viewValue: 'Bellsprout' }
            ]
        },
        {
            name: 'Water',
            disabled: true,
            pokemon: [
                { value: 'squirtle-3', viewValue: 'Squirtle' },
                { value: 'psyduck-4', viewValue: 'Psyduck' },
                { value: 'horsea-5', viewValue: 'Horsea' }
            ]
        },
        {
            name: 'Fire',
            pokemon: [
                { value: 'charmander-6', viewValue: 'Charmander' },
                { value: 'vulpix-7', viewValue: 'Vulpix' },
                { value: 'flareon-8', viewValue: 'Flareon' }
            ]
        },
        {
            name: 'Psychic',
            pokemon: [
                { value: 'mew-9', viewValue: 'Mew' },
                { value: 'mewtwo-10', viewValue: 'Mewtwo' }
            ]
        }
    ];
}

@Component({
    selector: 'select-with-groups',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Pokemon" [formControl]="control">
                @for (group of pokemonTypes; track group) {
                    <kbq-optgroup [label]="group.name" [disabled]="group.disabled">
                        @for (pokemon of group.pokemon; track pokemon) {
                            <kbq-option [value]="pokemon.value">{{ pokemon.viewValue }}</kbq-option>
                        }
                    </kbq-optgroup>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithGroupsAndNgContainer {
    control = new UntypedFormControl();
    pokemonTypes = [
        {
            name: 'Grass',
            pokemon: [{ value: 'bulbasaur-0', viewValue: 'Bulbasaur' }]
        }
    ];
}

@Component({
    selector: 'select-with-projected-group-label',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select multiple placeholder="Pokemon" [formControl]="control">
                @for (group of pokemonTypes; track group.name) {
                    <kbq-optgroup #groupRef="kbqOptgroup" [label]="group.name">
                        <div kbq-optgroup-label>
                            {{ group.name }}
                            <span class="count">{{ groupRef.selectedCount }}</span>
                        </div>
                        @for (pokemon of group.pokemon; track pokemon.value) {
                            <kbq-option [value]="pokemon.value">{{ pokemon.viewValue }}</kbq-option>
                        }
                    </kbq-optgroup>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithProjectedGroupLabel {
    readonly select = viewChild.required(KbqSelect);

    control = new UntypedFormControl();
    pokemonTypes = [
        {
            name: 'Grass',
            pokemon: [
                { value: 'bulbasaur-0', viewValue: 'Bulbasaur' },
                { value: 'oddish-1', viewValue: 'Oddish' }
            ]
        },
        {
            name: 'Water',
            pokemon: [{ value: 'squirtle-3', viewValue: 'Squirtle' }]
        }
    ];
}

@Component({
    imports: [
        KbqSelectModule,
        FormsModule
    ],
    template: `
        <form>
            <kbq-form-field>
                <kbq-select [(ngModel)]="value" />
            </kbq-form-field>
        </form>
    `
})
class InvalidSelectInForm {
    value: any;
}

@Component({
    imports: [
        ReactiveFormsModule,
        KbqSelectModule
    ],
    template: `
        <form [formGroup]="formGroup" (ngSubmit)="submitReactive()">
            <kbq-form-field>
                <kbq-select placeholder="Food" formControlName="food">
                    <kbq-option value="steak-0">Steak</kbq-option>
                    <kbq-option value="pizza-1">Pizza</kbq-option>
                </kbq-select>
                <kbq-error>Required</kbq-error>
            </kbq-form-field>
        </form>
    `
})
class SelectInsideFormGroup {
    readonly formGroupDirective = viewChild.required(FormGroupDirective);
    readonly select = viewChild.required(KbqSelect);

    formControl = new UntypedFormControl('', Validators.required);
    formGroup = new UntypedFormGroup({
        food: this.formControl
    });
    submitResult: string;

    submitReactive() {
        this.submitResult = this.formGroup.invalid ? 'invalid' : 'valid';
    }
}

@Component({
    imports: [
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Food" [(value)]="selectedFood">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class BasicSelectWithoutForms {
    readonly select = viewChild.required(KbqSelect);

    selectedFood: string | null;
    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'sandwich-2', viewValue: 'Sandwich' }
    ];

    avoidCollisionMockTarget() {}
}

@Component({
    imports: [
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Food" [(value)]="selectedFood">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class BasicSelectWithoutFormsPreselected {
    readonly select = viewChild.required(KbqSelect);

    selectedFood = 'pizza-1';
    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' }
    ];
}

@Component({
    imports: [
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Food" multiple [(value)]="selectedFoods">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class BasicSelectWithoutFormsMultiple {
    readonly select = viewChild.required(KbqSelect);

    selectedFoods: string[];
    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'sandwich-2', viewValue: 'Sandwich' }
    ];
}

@Component({
    selector: 'select-with-custom-trigger',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select #select="kbqSelect" placeholder="Food" [formControl]="control">
                <kbq-select-trigger>
                    {{ select.selected?.viewValue.split('').reverse().join('') }}
                </kbq-select-trigger>
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithCustomTrigger {
    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' }
    ];
    control = new UntypedFormControl();
}

@Component({
    selector: 'ng-model-compare-with',
    imports: [
        KbqSelectModule,
        FormsModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select [ngModel]="selectedFood" [compareWith]="comparator" (ngModelChange)="setFoodByCopy($event)">
                @for (food of foods; track food) {
                    <kbq-option [value]="food">
                        {{ food.viewValue }}
                    </kbq-option>
                }
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class NgModelCompareWithSelect {
    readonly select = viewChild.required(KbqSelect);
    readonly options = viewChildren(KbqOption);

    foods: { value: string; viewValue: string }[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' }
    ];
    selectedFood: { value: string; viewValue: string } = { value: 'pizza-1', viewValue: 'Pizza' };
    comparator: ((f1: any, f2: any) => boolean) | null = this.compareByValue;

    useCompareByValue() {
        this.comparator = this.compareByValue;
    }

    useCompareByReference() {
        this.comparator = this.compareByReference;
    }

    useNullComparator() {
        this.comparator = null;
    }

    compareByValue(f1: any, f2: any) {
        return f1 && f2 && f1.value === f2.value;
    }

    compareByReference(f1: any, f2: any) {
        return f1 === f2;
    }

    setFoodByCopy(newValue: { value: string; viewValue: string }) {
        this.selectedFood = { ...{}, ...newValue };
    }
}

@Component({
    imports: [
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-select placeholder="Food" [formControl]="control" [errorStateMatcher]="errorStateMatcher">
            @for (food of foods; track food) {
                <kbq-option [value]="food.value">
                    {{ food.viewValue }}
                </kbq-option>
            }
        </kbq-select>
    `
})
class CustomErrorBehaviorSelect {
    readonly select = viewChild.required(KbqSelect);

    control = new UntypedFormControl();
    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' }
    ];
    errorStateMatcher: ErrorStateMatcher;
}

@Component({
    imports: [
        KbqSelectModule,
        FormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Food" [(ngModel)]="selectedFoods">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class SingleSelectWithPreselectedArrayValues {
    readonly select = viewChild.required(KbqSelect);
    readonly options = viewChildren(KbqOption);

    foods: any[] = [
        { value: ['steak-0', 'steak-1'], viewValue: 'Steak' },
        { value: ['pizza-1', 'pizza-2'], viewValue: 'Pizza' },
        { value: ['tacos-2', 'tacos-3'], viewValue: 'Tacos' }
    ];
    selectedFoods = this.foods[1].value;
}

@Component({
    selector: 'select-without-option-centering',
    imports: [
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Food" [formControl]="control">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithoutOptionCentering {
    readonly select = viewChild.required(KbqSelect);
    readonly options = viewChildren(KbqOption);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' },
        { value: 'sandwich-3', viewValue: 'Sandwich' },
        { value: 'chips-4', viewValue: 'Chips' },
        { value: 'eggs-5', viewValue: 'Eggs' },
        { value: 'pasta-6', viewValue: 'Pasta' },
        { value: 'sushi-7', viewValue: 'Sushi' }
    ];
    control = new UntypedFormControl('pizza-1');
}

@Component({
    imports: [
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <!--<kbq-label>Select a thing</kbq-label>-->

            <kbq-select [placeholder]="placeholder">
                <kbq-option value="thing">A thing</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithFormFieldLabel {
    placeholder: string;
}

@Component({
    selector: 'select-with-long-label-option',
    imports: [
        KbqSelectModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select>
                <kbq-option value="value1">Not long text</kbq-option>
                <kbq-option
                    style="max-width: 200px;"
                    value="value2"
                    [kbqTooltipDisabled]="tooltipDisabled"
                    [kbqPlacementPriority]="placementPriority"
                >
                    Long long long long Long long long long Long long long long Long long long long Long long long long
                    Long long long long text
                </kbq-option>
                <kbq-option style="max-width: 200px;" value="value3" kbqPlacement="top">
                    {{ changingLabel }}
                </kbq-option>
                <!-- Two-line option: each line clips itself, so the overflow never reaches the option text. -->
                <kbq-option style="max-width: 200px;" value="value4" viewValue="Two line option">
                    <div class="name-line">Two line option</div>
                    <div class="kbq-option-caption">caption</div>
                </kbq-option>
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithLongOptionText {
    changingLabel: string =
        'Changed Long long long long Long long long long Long long long long Long long long long Long long long long Long long long long text';
    counter: number = 0;
    tooltipDisabled: boolean | undefined;
    placementPriority: string[] | undefined;

    changeLabel(): void {
        this.changingLabel = this.changingLabel.concat((this.counter++).toString());
    }
}

@Component({
    selector: 'multiple-select-with-customized-tag-content',
    imports: [
        KbqSelectModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select #select style="max-width: 300px" [multiple]="true" [value]="selected">
                <kbq-option value="value1">value</kbq-option>
                <kbq-option value="value2">value2</kbq-option>
                <kbq-option value="value3">value3</kbq-option>
                <kbq-option value="value4">Not long text</kbq-option>
                <kbq-option value="value5">Not long text</kbq-option>
                <kbq-option value="value6">Not long text</kbq-option>
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectWithCustomizedTagContent {
    readonly kbqSelect = viewChild.required<KbqSelect>('select');
    readonly nextTemplate = viewChild.required<TemplateRef<any>>('tagUpdated');

    selected = ['value1', 'value2', 'value3', 'value4', 'value5'];
    customizedTextToken = 'customizedTagContent';
}

@Component({
    selector: 'cdk-virtual-scroll-viewport-select',
    imports: [
        KbqSelectModule,
        KbqInputModule,
        KbqTagsModule,
        ReactiveFormsModule,
        FormsModule,
        ScrollingModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select [multiple]="true" [style]="style" [(value)]="values">
                <cdk-virtual-scroll-viewport [itemSize]="itemSize" [minBufferPx]="100" [maxBufferPx]="400">
                    <kbq-option *cdkVirtualFor="let option of options; templateCacheSize: 0" [value]="option">
                        {{ option }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>

                <kbq-cleaner />
            </kbq-select>
        </kbq-form-field>
    `
})
class CdkVirtualScrollViewportSelect<T = string> {
    readonly select = viewChild.required(KbqSelect);
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);

    scrollDispatcher = inject_1(ScrollDispatcher);
    itemSize = 32;
    control = new UntypedFormControl();
    isRequired: boolean;
    values: T[] = [];
    style = {};
    options: any[] = OPTIONS.sort();
}

@Component({
    selector: 'cdk-virtual-scroll-viewport-select-option-as-object',
    imports: [
        KbqSelectModule,
        KbqInputModule,
        KbqTagsModule,
        ReactiveFormsModule,
        FormsModule,
        ScrollingModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select [multiple]="true" [style]="style" [(value)]="values">
                <cdk-virtual-scroll-viewport [itemSize]="itemSize" [minBufferPx]="100" [maxBufferPx]="400">
                    <kbq-option *cdkVirtualFor="let option of options; templateCacheSize: 0" [value]="option">
                        {{ option.name }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>

                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false" [class.kbq-error]="select.errorState()">
                        {{ option.value.name }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>

                <kbq-cleaner />
            </kbq-select>
        </kbq-form-field>
    `
})
class CdkVirtualScrollViewportSelectOptionAsObject extends CdkVirtualScrollViewportSelect<{
    id: number;
    name: string;
}> {
    override scrollDispatcher: ScrollDispatcher;
    override values: any[] = [
        { id: 3, name: 'Anapa' },
        { id: 55, name: 'Lyubertsy' },
        { id: 114, name: 'Tomsk' }
    ];
    override options: { id: number; name: string }[] = OPTIONS.sort().map((option, index) => {
        return { id: index, name: option, active: true };
    });

    constructor() {
        const scrollDispatcher = inject_1(ScrollDispatcher);

        super();

        this.scrollDispatcher = scrollDispatcher;
    }
}

type CityOption = { id: number; name: string };

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        KbqInputModule,
        ReactiveFormsModule,
        FormsModule,
        ScrollingModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select [compareWith]="compareWith" [virtualOptionFactory]="virtualOptionFactory" [(value)]="value">
                <cdk-virtual-scroll-viewport [itemSize]="32" [minBufferPx]="100" [maxBufferPx]="400">
                    <kbq-option *cdkVirtualFor="let option of options; templateCacheSize: 0" [value]="option">
                        {{ option.name }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>
            </kbq-select>
        </kbq-form-field>
    `
})
class CdkVirtualScrollSingleSelectWithFactory {
    readonly select = viewChild.required(KbqSelect);
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);

    options = OPTIONS.sort().map((name, id) => ({ id, name }));
    value: CityOption | null = null;

    compareWith = (a: { id: number } | null, b: { id: number } | null) => a?.id === b?.id;

    virtualOptionFactory = (v: CityOption) => new KbqVirtualOption(v, false, v.name);
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        KbqInputModule,
        KbqTagsModule,
        ReactiveFormsModule,
        FormsModule,
        ScrollingModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select
                [multiple]="true"
                [compareWith]="compareWith"
                [virtualOptionFactory]="virtualOptionFactory"
                [(value)]="values"
            >
                <cdk-virtual-scroll-viewport [itemSize]="32" [minBufferPx]="100" [maxBufferPx]="400">
                    <kbq-option *cdkVirtualFor="let option of options; templateCacheSize: 0" [value]="option">
                        {{ option.name }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>
            </kbq-select>
        </kbq-form-field>
    `
})
class CdkVirtualScrollMultipleWithFactory {
    readonly select = viewChild.required(KbqSelect);
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);

    options = OPTIONS.sort().map((name, id) => ({ id, name }));
    values: CityOption[] = [];

    compareWith = (a: { id: number } | null, b: { id: number } | null) => a?.id === b?.id;

    virtualOptionFactory = (v: CityOption) => new KbqVirtualOption(v, false, v.name);
}

/**
 * Virtual scroll over a source the consumer narrows down (search). Unlike the fixtures above, `*cdkVirtualFor`
 * keeps its default template cache: recycled option views are exactly what makes a selected `KbqOption` start
 * carrying another item's value once the source is filtered.
 */
@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        ReactiveFormsModule,
        ScrollingModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select
                placeholder="Placeholder"
                [compareWith]="compareWith"
                [formControl]="control"
                [virtualOptionFactory]="virtualOptionFactory"
            >
                <cdk-virtual-scroll-viewport [itemSize]="32" [minBufferPx]="100" [maxBufferPx]="200">
                    <kbq-option *cdkVirtualFor="let option of visible" [value]="option">
                        {{ option.name }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>
            </kbq-select>
        </kbq-form-field>
    `
})
class CdkVirtualScrollFilteredSelect {
    readonly select = viewChild.required(KbqSelect);

    readonly options: CityOption[] = OPTIONS.map((name, id) => ({ id, name }));
    visible: CityOption[] = [...this.options];
    control = new FormControl<CityOption | null>(null);

    compareWith = (a: CityOption | null, b: CityOption | null) => a?.id === b?.id;

    virtualOptionFactory: ((value: CityOption) => KbqVirtualOption) | undefined = (value) =>
        new KbqVirtualOption(value, false, value.name);
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        ReactiveFormsModule,
        ScrollingModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select
                placeholder="Placeholder"
                [compareWith]="compareWith"
                [formControl]="control"
                [virtualOptionFactory]="virtualOptionFactory"
            >
                <cdk-virtual-scroll-viewport [itemSize]="32" [minBufferPx]="100" [maxBufferPx]="200">
                    <kbq-option *cdkVirtualFor="let option of visible; trackBy: trackByIndex" [value]="option">
                        {{ option.name }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>
            </kbq-select>
        </kbq-form-field>
    `
})
class CdkVirtualScrollTrackByIndexSelect extends CdkVirtualScrollFilteredSelect {
    readonly trackByIndex = (index: number) => index;
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        ReactiveFormsModule,
        ScrollingModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select
                placeholder="Placeholder"
                [compareWith]="compareWith"
                [formControl]="control"
                [virtualOptionFactory]="virtualOptionFactory"
            >
                <cdk-virtual-scroll-viewport [itemSize]="32" [minBufferPx]="100" [maxBufferPx]="200">
                    <kbq-option *cdkVirtualFor="let option of visible; trackBy: trackById" [value]="option">
                        {{ option.name }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>
            </kbq-select>
        </kbq-form-field>
    `
})
class CdkVirtualScrollTrackByIdSelect extends CdkVirtualScrollFilteredSelect {
    readonly trackById = (_: number, option: CityOption) => option.id;
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        ScrollingModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Placeholder">
                <cdk-virtual-scroll-viewport [itemSize]="32" [minBufferPx]="100" [maxBufferPx]="200">
                    @if (bindValue) {
                        <kbq-option
                            *cdkVirtualFor="let option of visible; trackBy: trackByIndex"
                            [value]="option.categoryId"
                        >
                            {{ option.name }}
                        </kbq-option>
                    } @else {
                        <kbq-option *cdkVirtualFor="let option of visible; trackBy: trackByIndex">
                            {{ option.name }}
                        </kbq-option>
                    }
                </cdk-virtual-scroll-viewport>
            </kbq-select>
        </kbq-form-field>
    `
})
class CdkVirtualScrollDuplicateValueSelect {
    readonly select = viewChild.required(KbqSelect);

    readonly options = Array.from({ length: 20 }, (_, id) => ({
        id,
        categoryId: id % 3,
        name: `item ${id}`
    }));
    visible = [...this.options];
    bindValue = true;

    readonly trackByIndex = (index: number) => index;
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Placeholder" [compareWith]="compareWith">
                @if (trackByIndex) {
                    @for (option of items; track $index) {
                        <kbq-option [value]="option">{{ option.name }}</kbq-option>
                    }
                } @else {
                    @for (option of items; track option.id) {
                        <kbq-option [value]="option">{{ option.name }}</kbq-option>
                    }
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class NonVirtualRebindSelect {
    readonly select = viewChild.required(KbqSelect);

    items: CityOption[] = [
        { id: 0, name: 'First' },
        { id: 1, name: 'Second' },
        { id: 2, name: 'Third' }
    ];
    trackByIndex = false;

    compareWith = (a: CityOption | null, b: CityOption | null) => a?.id === b?.id;
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select multiple placeholder="Placeholder" [compareWith]="compareWith">
                @for (option of items; track $index) {
                    <kbq-option [value]="option">{{ option.name }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class NonVirtualRebindMultiSelect {
    readonly select = viewChild.required(KbqSelect);

    items: CityOption[] = [
        { id: 0, name: 'First' },
        { id: 1, name: 'Second' },
        { id: 2, name: 'Third' }
    ];

    compareWith = (a: CityOption | null, b: CityOption | null) => a?.id === b?.id;
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Placeholder">
                @for (option of options; track option.id) {
                    <kbq-option [value]="option">{{ option.name }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class FreshObjectSelect {
    readonly select = viewChild.required(KbqSelect);

    get options(): CityOption[] {
        return [
            { id: 0, name: 'First' },
            { id: 1, name: 'Second' },
            { id: 2, name: 'Third' }
        ];
    }
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Placeholder">
                @for (item of items; track $index) {
                    <kbq-option [value]="item">{{ item.name }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class IndexTrackedObjectSelect {
    readonly select = viewChild.required(KbqSelect);

    items: CityOption[] = [
        { id: 0, name: 'First' },
        { id: 1, name: 'Second' },
        { id: 2, name: 'Third' }
    ];
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Placeholder">
                @for (item of items; track $index) {
                    <kbq-option [value]="item">{{ item }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class PrimitiveRebindSelect {
    readonly select = viewChild.required(KbqSelect);

    items = ['a', 'b', 'c'];
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Placeholder" [compareWith]="compareWith">
                <kbq-option>Any</kbq-option>
                @for (option of items; track $index) {
                    <kbq-option [value]="option">{{ option.name }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class ValueLessOptionRebindSelect {
    readonly select = viewChild.required(KbqSelect);

    items: CityOption[] = [
        { id: 0, name: 'First' },
        { id: 1, name: 'Second' },
        { id: 2, name: 'Third' }
    ];

    compareWith = (a: CityOption | null, b: CityOption | null): boolean =>
        (a as CityOption).id === (b as CityOption).id;
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select multiple placeholder="Placeholder">
                @for (value of values; track $index) {
                    <kbq-option [value]="value">{{ value ?? 'Any' }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class NullOptionRebindSelect {
    readonly select = viewChild.required(KbqSelect);

    values: (string | null)[] = [null, 'a', 'b'];
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Placeholder" [compareWith]="compareWith">
                @for (option of items; track $index) {
                    <kbq-option [value]="option">{{ option.name }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class DuplicateMatchRebindSelect {
    readonly select = viewChild.required(KbqSelect);

    items: CityOption[] = [
        { id: 1, name: 'Apricot' },
        { id: 2, name: 'Apple' },
        { id: 3, name: 'Banana' }
    ];

    compareWith = (a: CityOption | null, b: CityOption | null) => a?.name === b?.name;
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select multiple placeholder="Placeholder" [formControl]="control">
                @for (value of values; track $index) {
                    <kbq-option [value]="value">{{ value ?? 'Any' }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class DuplicateNullMultiSelect {
    readonly select = viewChild.required(KbqSelect);

    values: (string | null)[] = [null, 'pizza-1', null];
    control = new UntypedFormControl([]);
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select multiple placeholder="Placeholder" [compareWith]="compareWith" [formControl]="control">
                @for (option of options; track option) {
                    <kbq-option [value]="option">{{ option.name }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class DuplicateNameMultiSelect {
    readonly select = viewChild.required(KbqSelect);

    options: CityOption[] = [
        { id: 1, name: 'Apple' },
        { id: 4, name: 'Apple' }
    ];
    control = new UntypedFormControl([]);

    compareWith = (a: CityOption | null, b: CityOption | null) => a?.name === b?.name;
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Placeholder" [showPreselectedValues]="true">
                @for (option of options; track option.id) {
                    <kbq-option [value]="option">{{ option.name }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class FreshObjectShowPreselectedSelect {
    readonly select = viewChild.required(KbqSelect);

    get options(): CityOption[] {
        return [
            { id: 0, name: 'First' },
            { id: 1, name: 'Second' },
            { id: 2, name: 'Third' }
        ];
    }
}

/** Same as `CdkVirtualScrollFilteredSelect`, but the trigger is rendered by the consumer. */
@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        ReactiveFormsModule,
        ScrollingModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select
                #select="kbqSelect"
                placeholder="Placeholder"
                [compareWith]="compareWith"
                [formControl]="control"
                [virtualOptionFactory]="virtualOptionFactory"
            >
                <ng-container kbq-select-trigger>Custom: {{ select.triggerValue }}</ng-container>

                <cdk-virtual-scroll-viewport [itemSize]="32" [minBufferPx]="100" [maxBufferPx]="200">
                    <kbq-option *cdkVirtualFor="let option of visible" [value]="option">
                        {{ option.name }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>
            </kbq-select>
        </kbq-form-field>
    `
})
class CdkVirtualScrollFilteredSelectWithCustomTrigger extends CdkVirtualScrollFilteredSelect {}

/** Multiple selection over a source the consumer narrows down (search). */
@Component({
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        KbqTagsModule,
        ReactiveFormsModule,
        ScrollingModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select
                multiple
                placeholder="Placeholder"
                [compareWith]="compareWith"
                [formControl]="control"
                [virtualOptionFactory]="virtualOptionFactory"
            >
                <cdk-virtual-scroll-viewport [itemSize]="32" [minBufferPx]="100" [maxBufferPx]="200">
                    <kbq-option *cdkVirtualFor="let option of visible" [value]="option">
                        {{ option.name }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>
            </kbq-select>
        </kbq-form-field>
    `
})
class CdkVirtualScrollFilteredMultiSelect {
    readonly select = viewChild.required(KbqSelect);

    readonly options: CityOption[] = OPTIONS.map((name, id) => ({ id, name }));
    visible: CityOption[] = [...this.options];
    control = new FormControl<CityOption[]>([]);

    compareWith = (a: CityOption | null, b: CityOption | null) => a?.id === b?.id;

    virtualOptionFactory = (value: CityOption) => new KbqVirtualOption(value, false, value.name);
}

@Component({
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        <form [formGroup]="form">
            <kbq-form-field>
                <kbq-select formControlName="select" [errorStateMatcher]="errorStateMatcher">
                    <kbq-option value="steak-0">Steak</kbq-option>
                    <kbq-option value="pizza-1">Pizza</kbq-option>
                </kbq-select>
            </kbq-form-field>
            <button type="submit">Submit</button>
        </form>
    `
})
class SelectWithErrorStateMatcher {
    readonly select = viewChild.required(KbqSelect);

    readonly form = new FormGroup({ select: new FormControl('', Validators.required) });
    errorStateMatcher: ErrorStateMatcher = new ErrorStateMatcher();
}

@Component({
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        <form [formGroup]="form">
            <kbq-form-field>
                <kbq-select formControlName="select">
                    <kbq-option value="1">1</kbq-option>
                    <kbq-option value="2">2</kbq-option>
                </kbq-select>
            </kbq-form-field>
        </form>
    `,
    providers: [kbqErrorStateMatcherProvider(customErrorStateMatcher)]
})
class SelectWithDIErrorStateMatcher {
    readonly select = viewChild.required(KbqSelect);

    readonly form = new FormGroup({ select: new FormControl('', Validators.required) });
}

@Component({
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-select [formControl]="control">
                <kbq-option value="1">1</kbq-option>
                <kbq-option value="2">2</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectControlWithAsyncValidators {
    readonly select = viewChild.required(KbqSelect);

    readonly control = new FormControl<string>('', {
        nonNullable: true,
        asyncValidators: [getAsyncValidator()]
    });
}

@Component({
    selector: 'ng-model-select',
    imports: [KbqSelectModule, FormsModule],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Food" ngModel [disabled]="isDisabled">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">
                        {{ food.viewValue }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class NgModelSelect {
    readonly select = viewChild.required(KbqSelect);
    readonly options = viewChildren(KbqOption);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' }
    ];
    isDisabled: boolean;
}

@Component({
    selector: 'ng-if-select',
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        @if (isShowing) {
            <div>
                <kbq-form-field>
                    <kbq-select placeholder="Food I want to eat right now" [formControl]="control">
                        @for (food of foods; track food) {
                            <kbq-option [value]="food.value">
                                {{ food.viewValue }}
                            </kbq-option>
                        }
                    </kbq-select>
                </kbq-form-field>
            </div>
        }
    `
})
class NgIfSelect {
    readonly select = viewChild.required(KbqSelect);

    isShowing = false;
    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' }
    ];
    control = new UntypedFormControl('pizza-1');
}

@Component({
    selector: 'basic-select-initially-hidden',
    imports: [KbqSelectModule],
    template: `
        <kbq-form-field>
            <kbq-select [style.display]="isVisible ? 'block' : 'none'">
                <kbq-option value="value">There are no other options</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class BasicSelectInitiallyHidden {
    readonly select = viewChild.required(KbqSelect);

    isVisible = false;
}

@Component({
    selector: 'basic-select-no-placeholder',
    imports: [KbqSelectModule],
    template: `
        <kbq-form-field>
            <kbq-select>
                <kbq-option value="value">There are no other options</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class BasicSelectNoPlaceholder {}

@Component({
    imports: [KbqSelectModule],
    template: `
        <kbq-form-field style="width: 300px">
            <kbq-select [panelWidth]="panelWidth">
                <kbq-option value="option1">
                    Long long long long long long long long long long long long long long long long long long long long
                    long long long long long long long long long long long long long long long long long long long long
                    long long long long long long long long long option
                </kbq-option>
                <kbq-option value="option2">Option2</kbq-option>
                <kbq-option value="option3">Option3</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class SelectWithPanelWidth {
    panelWidth: KbqPanelWidth;
}

@Component({
    imports: [KbqSelectModule],
    template: `
        <kbq-form-field style="width: 300px">
            <kbq-select [multilineOptions]="multilineOptions" [panelWidth]="panelWidth" [panelClass]="panelClass">
                <kbq-option value="option1">Option1</kbq-option>
                <kbq-option value="option2">Option2</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithMultilineOptions {
    multilineOptions = false;
    panelWidth: KbqPanelWidth = null;
    panelClass = ['custom-one', 'custom-two'];
}

@Component({
    imports: [KbqSelectModule, ScrollingModule],
    template: `
        <kbq-form-field style="width: 300px">
            <kbq-select multilineOptions>
                <cdk-virtual-scroll-viewport itemSize="32">
                    <kbq-option *cdkVirtualFor="let option of options" [value]="option">
                        {{ option }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithMultilineOptionsAndVirtualScroll {
    readonly options = ['option1', 'option2'];
}

@Component({
    imports: [KbqSelectModule],
    template: `
        <kbq-form-field style="width: 300px">
            <kbq-select [panelMaxHeight]="panelMaxHeight">
                <kbq-option value="option1">Option1</kbq-option>
                <kbq-option value="option2">Option2</kbq-option>
                <kbq-option value="option3">Option3</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class SelectWithPanelMaxHeight {
    panelMaxHeight: KbqPanelMaxHeight | undefined;
}

@Component({
    imports: [KbqSelectModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <kbq-form-field style="width: 300px">
            <kbq-select [panelWidth]="panelWidth" [panelMinWidth]="panelMinWidth">
                <kbq-form-field kbqSelectSearch>
                    <input kbqInput type="text" [formControl]="searchCtrl" />
                </kbq-form-field>
                <kbq-option value="option1">
                    Long long long long long long long long long long long long long long long long option
                </kbq-option>
                <kbq-option value="option2">Option2</kbq-option>
                <kbq-option value="option3">Option3</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
class SelectWithSearchAndPanelWidth {
    panelWidth: KbqPanelWidth | null = null;
    panelMinWidth = 200;
    searchCtrl = new UntypedFormControl();
}

@Component({
    imports: [KbqSelectModule],
    template: `
        <kbq-form-field style="width: 300px">
            <kbq-select>
                <kbq-option value="option1">Option1</kbq-option>
                <kbq-option value="option2">Option2</kbq-option>
                <kbq-option value="option3">Option3</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class BaseSelect {}

@Component({
    selector: 'select-with-show-preselected-values-single',
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-select [formControl]="control" [showPreselectedValues]="showPreselectedValues">
                <kbq-option value="steak">Steak</kbq-option>
                <kbq-option value="pizza">Pizza</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithShowPreselectedValuesSingle {
    readonly select = viewChild.required(KbqSelect);

    showPreselectedValues = true;
    control = new UntypedFormControl('unknown-value');
}

@Component({
    selector: 'select-with-show-preselected-values-multiple',
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-select
                multiple
                multiline
                selectAll
                [formControl]="control"
                [showPreselectedValues]="showPreselectedValues"
            >
                <kbq-option value="steak">Steak</kbq-option>
                <kbq-option value="pizza">Pizza</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithShowPreselectedValuesMultiple {
    readonly select = viewChild.required(KbqSelect);

    showPreselectedValues = true;
    control = new UntypedFormControl(['unknown-value-1', 'pizza', 'unknown-value-2']);
}

@Component({
    selector: 'select-with-search-and-preselected-value',
    imports: [KbqSelectModule, KbqInputModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-select [showPreselectedValues]="true" [(value)]="value">
                <kbq-form-field kbqSelectSearch>
                    <input kbqInput type="text" [formControl]="searchCtrl" />
                </kbq-form-field>

                @for (option of options; track option) {
                    <kbq-option [value]="option">{{ option }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithSearchAndPreselectedValue {
    readonly select = viewChild.required(KbqSelect);

    searchCtrl = new UntypedFormControl('');
    options = ['One', 'Two', 'Three'];

    /** Deliberately absent from `options`, as a value from an already unloaded page would be. */
    value = 'Unknown';
}

const ASYNC_OPTIONS_PAGE_SIZE = 10;

@Component({
    selector: 'select-with-async-options',
    imports: [KbqSelectModule],
    template: `
        <kbq-form-field>
            <kbq-select
                [compareWith]="compareWith"
                [showPreselectedValues]="showPreselectedValues"
                [value]="value"
                [virtualOptionFactory]="virtualOptionFactory"
            >
                @for (option of options; track option.id) {
                    <kbq-option [value]="option">{{ option.name }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithAsyncOptions {
    readonly select = viewChild.required(KbqSelect);

    /** Starts empty: options only arrive once a page has been loaded. */
    options: CityOption[] = [];
    value: CityOption = { id: 0, name: 'Option #0' };
    showPreselectedValues = true;

    compareWith = (a: CityOption | null, b: CityOption | null) => a?.id === b?.id;

    virtualOptionFactory = (value: CityOption) => new KbqVirtualOption(value, false, value.name);

    /** Appends a page of options, as an infinite-paging consumer would. */
    loadPage(page: number): void {
        this.options = [
            ...this.options,
            ...Array.from({ length: ASYNC_OPTIONS_PAGE_SIZE }).map((_, index) => {
                const id = page * ASYNC_OPTIONS_PAGE_SIZE + index;

                return { id, name: `Option #${id}` };
            })
        ];
    }
}

@Component({
    selector: 'multi-select-with-trigger-values-limit',
    imports: [KbqSelectModule, ReactiveFormsModule, KbqIconModule, KbqTagsModule],
    template: `
        <kbq-form-field>
            <kbq-select multiple placeholder="Food" [formControl]="control" [triggerValuesLimit]="triggerValuesLimit">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">{{ food.viewValue }}</kbq-option>
                }
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false">
                        {{ option.viewValue }}
                        @if (!option.disabled && !select.disabled()) {
                            <i
                                kbq-icon="kbq-xmark-s_16"
                                kbqTagRemove
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            ></i>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectWithTriggerValuesLimit {
    readonly select = viewChild.required(KbqSelect);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' },
        { value: 'sandwich-3', viewValue: 'Sandwich' },
        { value: 'chips-4', viewValue: 'Chips' },
        { value: 'eggs-5', viewValue: 'Eggs' }
    ];
    control = new UntypedFormControl();
    triggerValuesLimit: number;
}

@Component({
    selector: 'multi-select-with-configurable-inputs',
    imports: [KbqSelectModule, ReactiveFormsModule, KbqIconModule, KbqTagsModule],
    template: `
        <kbq-form-field style="width: 80px">
            <kbq-select
                multiple
                placeholder="Food"
                [formControl]="control"
                [hasBackdrop]="hasBackdrop"
                [backdropClass]="backdropClass"
                [hiddenItemsText]="hiddenItemsText"
                [multiline]="multiline"
                (valueChange)="valueChangeListener($event)"
            >
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">{{ food.viewValue }}</kbq-option>
                }
                <ng-template #kbqSelectTagContent let-option>
                    <kbq-tag [selectable]="false">{{ option.viewValue }}</kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectWithConfigurableInputs {
    readonly select = viewChild.required(KbqSelect);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' },
        { value: 'sandwich-3', viewValue: 'Sandwich' },
        { value: 'chips-4', viewValue: 'Chips' },
        { value: 'eggs-5', viewValue: 'Eggs' },
        { value: 'pasta-6', viewValue: 'Pasta' },
        { value: 'sushi-7', viewValue: 'Sushi' }
    ];
    control = new UntypedFormControl();
    hasBackdrop = false;
    backdropClass = 'cdk-overlay-transparent-backdrop';
    hiddenItemsText: string | undefined = '+{{ number }}';
    multiline = false;
    valueChangeListener = vi.fn();
}

@Component({
    selector: 'select-with-scrolled-to-bottom',
    imports: [KbqSelectModule],
    template: `
        <kbq-form-field>
            <kbq-select [scrolledToBottomOffset]="scrolledToBottomOffset" (scrolledToBottom)="onScrolledToBottom()">
                @for (option of options; track option) {
                    <kbq-option [value]="option">{{ option }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithScrolledToBottom {
    readonly select = viewChild.required(KbqSelect);

    options: string[] = Array.from({ length: 50 }, (_, i) => `Option ${i + 1}`);
    scrolledToBottomOffset = 0;
    emitCount = 0;

    onScrolledToBottom() {
        this.emitCount += 1;
    }
}

@Component({
    selector: 'virtual-select-with-scrolled-to-bottom',
    imports: [KbqSelectModule, ScrollingModule],
    template: `
        <kbq-form-field>
            <kbq-select [scrolledToBottomOffset]="scrolledToBottomOffset" (scrolledToBottom)="onScrolledToBottom()">
                <cdk-virtual-scroll-viewport [itemSize]="32" [minBufferPx]="100" [maxBufferPx]="400">
                    <kbq-option *cdkVirtualFor="let option of options; templateCacheSize: 0" [value]="option">
                        {{ option }}
                    </kbq-option>
                </cdk-virtual-scroll-viewport>
            </kbq-select>
        </kbq-form-field>
    `
})
class VirtualSelectWithScrolledToBottom {
    readonly select = viewChild.required(KbqSelect);
    readonly viewport = viewChild.required(CdkVirtualScrollViewport);

    options: string[] = Array.from({ length: 100 }, (_, i) => `Option ${i + 1}`);
    scrolledToBottomOffset = 0;
    emitCount = 0;

    onScrolledToBottom() {
        this.emitCount += 1;
    }
}

@Component({
    selector: 'multi-select-with-cleaner',
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-select multiple multiline [formControl]="control">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value" [disabled]="disabledOptions.includes(food.value)">
                        {{ food.viewValue }}
                    </kbq-option>
                }
                <kbq-cleaner />
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectWithCleaner {
    readonly select = viewChild.required(KbqSelect);

    foods = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' }
    ];
    disabledOptions: string[] = [];
    control = new UntypedFormControl(['steak-0', 'pizza-1']);
}

@Component({
    selector: 'multi-select-with-clear-predicate',
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-select multiple [formControl]="control" [clearPredicate]="clearPredicate">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value" [disabled]="food.disabled">{{ food.viewValue }}</kbq-option>
                }
                <kbq-cleaner />
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectWithClearPredicate {
    readonly select = viewChild.required(KbqSelect);

    readonly foods = [
        { value: 'steak-0', viewValue: 'Steak', disabled: false },
        { value: 'pizza-1', viewValue: 'Pizza', disabled: true }
    ];
    control = new UntypedFormControl(['steak-0', 'pizza-1']);

    clearPredicate: (option: KbqOptionBase) => boolean = () => true;
}

@Component({
    selector: 'select-with-cleaner-without-template-ref',
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-select [formControl]="control">
                <kbq-option value="pizza">Pizza</kbq-option>
                <kbq-cleaner />
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithCleanerWithoutTemplateRef {
    readonly control = new UntypedFormControl('pizza');
}

@Component({
    selector: 'standalone-select',
    imports: [KbqSelect, KbqOption],
    template: `
        <kbq-select>
            <kbq-option [value]="0">Option</kbq-option>
        </kbq-select>
    `
})
class StandaloneSelect {
    readonly select = viewChild.required(KbqSelect);
}

@Component({
    selector: 'select-with-label',
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-label>Food</kbq-label>
            <kbq-select [formControl]="control" [placeholder]="placeholder">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">{{ food.viewValue }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithLabel {
    readonly select = viewChild.required(KbqSelect);

    placeholder: string | undefined;
    foods = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' }
    ];
    control = new UntypedFormControl();
}

@Component({
    selector: 'select-with-aria-label',
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select aria-label="Pick a food">
                <kbq-option value="steak-0">Steak</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithAriaLabel {
    readonly select = viewChild.required(KbqSelect);
}

@Component({
    selector: 'select-with-aria-name',
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <span id="external-select-label">External name</span>
        <kbq-form-field>
            @if (label()) {
                <kbq-label>{{ label() }}</kbq-label>
            }
            <kbq-select [placeholder]="placeholder()" [aria-label]="ariaLabel()" [aria-labelledby]="ariaLabelledby()">
                <kbq-option value="ops">ops</kbq-option>
                <kbq-option value="dev">dev</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithAriaName {
    readonly select = viewChild.required(KbqSelect);

    readonly label = signal<string | null>(null);
    readonly ariaLabel = signal<string | null>(null);
    readonly ariaLabelledby = signal<string | null | undefined>(null);
    readonly placeholder = signal('Country');
}

/** Named by neither a form-field label nor an `aria-label` — the ordinary placeholder-only select. */
@Component({
    selector: 'select-with-placeholder-only',
    imports: [
        KbqFormFieldModule,
        KbqSelectModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Country">
                <kbq-option value="ru">Russia</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithPlaceholderOnly {
    readonly select = viewChild.required(KbqSelect);
}

/** Multiple select left on the built-in tag rendering, i.e. with the built-in remove control. */
@Component({
    selector: 'multi-select-with-default-tags',
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select multiple [formControl]="control">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">{{ food.viewValue }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectWithDefaultTags {
    readonly select = viewChild.required(KbqSelect);

    foods = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' }
    ];
    control = new UntypedFormControl();
}

/** The first selected value has no remove button, so the button list is not the option list. */
@Component({
    selector: 'multi-select-with-partial-remove',
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        KbqTagsModule,
        KbqIconModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select multiple [formControl]="control">
                @for (food of foods; track food) {
                    <kbq-option [value]="food.value">{{ food.viewValue }}</kbq-option>
                }
                <ng-template #kbqSelectTagContent let-option let-select="select">
                    <kbq-tag [selectable]="false">
                        {{ option.viewValue }}
                        @if (option.value !== 'steak-0') {
                            <button
                                type="button"
                                kbqTagRemove
                                [tabIndex]="0"
                                (click)="select.onRemoveMatcherItem(option, $event)"
                            >
                                <i kbq-icon="kbq-xmark-s_16"></i>
                            </button>
                        }
                    </kbq-tag>
                </ng-template>
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectWithPartialRemove {
    readonly select = viewChild.required(KbqSelect);

    foods = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos' },
        { value: 'nachos-3', viewValue: 'Nachos' }
    ];
    control = new UntypedFormControl(['steak-0', 'pizza-1', 'tacos-2', 'nachos-3']);
}

/** Panel order is deliberately the reverse of the numeric order the removed comparator would impose. */
@Component({
    selector: 'multi-select-with-numeric-values',
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select multiple [formControl]="control">
                @for (amount of amounts; track amount) {
                    <kbq-option [value]="amount">{{ amount }}</kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `
})
class MultiSelectWithNumericValues {
    readonly select = viewChild.required(KbqSelect);

    amounts = [30, 20, 10];
    control = new UntypedFormControl();
}

@Component({
    selector: 'select-with-states',
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        KbqInputModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select placeholder="Food" [formControl]="control">
                <!-- The search field is a control of its own, and the fixture is run through axe. -->
                <kbq-form-field kbqSelectSearch>
                    <input kbqInput aria-label="Search" type="text" [formControl]="searchControl" />
                </kbq-form-field>

                @switch (state) {
                    @case ('loading') {
                        <kbq-select-loading />
                    }
                    @case ('error') {
                        <kbq-select-error>
                            <span kbq-select-error-text>Could not load the list</span>
                        </kbq-select-error>
                    }
                    @case ('no-options') {
                        <kbq-select-no-options>Nothing to choose from</kbq-select-no-options>
                    }
                    @default {
                        @for (food of foods; track food) {
                            <kbq-option [value]="food">{{ food }}</kbq-option>
                        }
                    }
                }

                <div kbq-select-search-empty-result>Nothing found</div>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithStates {
    readonly select = viewChild.required(KbqSelect);

    state: 'loading' | 'error' | 'no-options' | 'options' = 'options';
    foods = ['Steak', 'Pizza'];
    control = new UntypedFormControl();
    searchControl = new UntypedFormControl();
}

type FooterContent =
    | 'action'
    | 'disabled-action'
    | 'link'
    | 'disabled-link'
    | 'action-and-link'
    | 'disabled-action-and-link'
    | 'caption';

@Component({
    selector: 'select-with-footer',
    imports: [KbqFormFieldModule, KbqSelectModule],
    template: `
        <kbq-form-field>
            <kbq-select>
                <kbq-option value="steak">Steak</kbq-option>
                <kbq-option value="pizza">Pizza</kbq-option>
                <kbq-select-footer>
                    @switch (footer) {
                        @case ('action') {
                            <button type="button" kbq-select-footer-item>Add</button>
                        }
                        @case ('disabled-action') {
                            <button disabled type="button" kbq-select-footer-item>Add</button>
                        }
                        @case ('link') {
                            <a href="https://koobiq.io">Link</a>
                        }
                        @case ('disabled-link') {
                            <a class="kbq-disabled" href="https://koobiq.io" kbq-select-footer-item>Link</a>
                        }
                        @case ('action-and-link') {
                            <button type="button" kbq-select-footer-item>Add</button>
                            <a href="https://koobiq.io">Link</a>
                        }
                        @case ('disabled-action-and-link') {
                            <button disabled type="button" kbq-select-footer-item>Add</button>
                            <a href="https://koobiq.io">Link</a>
                        }
                        @default {
                            Caption
                        }
                    }
                </kbq-select-footer>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithFooter {
    readonly select = viewChild.required(KbqSelect);

    footer: FooterContent = 'action';
}

@Component({
    selector: 'select-with-search-and-footer',
    imports: [
        KbqFormFieldModule,
        KbqSelectModule,
        KbqInputModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-select>
                <kbq-form-field kbqSelectSearch>
                    <input kbqInput aria-label="Search" [formControl]="searchControl" />
                </kbq-form-field>
                <kbq-option value="steak">Steak</kbq-option>
                <kbq-select-footer>Add</kbq-select-footer>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithSearchAndFooter {
    readonly select = viewChild.required(KbqSelect);

    readonly searchControl = new UntypedFormControl();
}

describe('KbqSelect', () => {
    let overlayContainer: OverlayContainer;
    let overlayContainerElement: HTMLElement;
    let dir: { value: 'ltr' | 'rtl' };
    const scrolledSubject: Subject<any> = new Subject();

    /**
     * Configures the test module for KbqSelect with the given declarations. This is broken out so
     * that we're only compiling the necessary test components for each test in order to speed up
     * overall test time.
     * @param declarations Components to declare for this block
     */
    function configureKbqSelectTestingModule(declarations: any[], extraImports: any[] = []) {
        TestBed.configureTestingModule({
            imports: [
                KbqFormFieldModule,
                KbqSelectModule,
                KbqInputModule,
                KbqTagsModule,
                ReactiveFormsModule,
                FormsModule,
                ScrollingModule,
                ...extraImports,
                ...declarations
            ],
            providers: [
                { provide: Directionality, useFactory: () => (dir = { value: 'ltr' }) },
                {
                    provide: ScrollDispatcher,
                    useFactory: () => ({
                        scrolled: () => scrolledSubject.asObservable(),
                        ancestorScrolled: () => scrolledSubject.asObservable(),
                        getAncestorScrollContainers: () => [],
                        register: () => {},
                        deregister: () => {}
                    })
                }
            ]
        }).compileComponents();

        inject([OverlayContainer], (oc: OverlayContainer) => {
            overlayContainer = oc;
            overlayContainerElement = oc.getContainerElement();
        })();
    }

    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        overlayContainer?.ngOnDestroy();
    });

    describe('core', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([
                BasicSelect,
                BasicEvents,
                MultiSelect,
                MultiSelectWithCleaner,
                MultiSelectWithClearPredicate,
                SelectWithGroups,
                SelectWithGroupsAndNgContainer,
                SelectWithProjectedGroupLabel,
                SelectWithFormFieldLabel,
                SelectWithChangeEvent
            ]);
        });

        describe('accessibility', () => {
            describe('for select', () => {
                let fixture: ComponentFixture<BasicSelect>;
                let select: HTMLElement;

                beforeEach(async () => {
                    fixture = TestBed.createComponent(BasicSelect);
                    fixture.detectChanges();
                    select = fixture.debugElement.query(By.css('kbq-select')).nativeElement;
                    await vi.runOnlyPendingTimersAsync();
                });

                afterEach(() => vi.runOnlyPendingTimersAsync());

                it('should set the tabindex of the select to 0 by default', async () => {
                    expect(select.getAttribute('tabindex')).toEqual('0');
                });

                it('should be able to override the tabindex', async () => {
                    fixture.componentInstance.tabIndexOverride = 3;
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    expect(select.getAttribute('tabindex')).toBe('3');
                });

                it('should set the tabindex of the select to -1 if disabled', async () => {
                    fixture.componentInstance.control.disable();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();
                    expect(select.getAttribute('tabindex')).toEqual('-1');

                    fixture.componentInstance.control.enable();
                    fixture.detectChanges();
                    expect(select.getAttribute('tabindex')).toEqual('0');
                });

                it('should select options via the UP/DOWN arrow keys on a closed select', async () => {
                    const formControl = fixture.componentInstance.control;
                    const options = fixture.componentInstance.options();

                    expect(formControl.value).toBeFalsy();

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);

                    expect(options[0].selected).toBe(true);

                    expect(formControl.value).toBe(options[0].value);

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);

                    // Note that the third option is skipped, because it is disabled.
                    expect(options[3].selected).toBe(true);

                    expect(formControl.value).toBe(options[3].value);

                    dispatchKeyboardEvent(select, 'keydown', UP_ARROW);
                    await vi.runOnlyPendingTimersAsync();

                    expect(options[1].selected).toBe(true);

                    expect(formControl.value).toBe(options[1].value);
                });

                it('should resume focus from selected item after selecting via click', async () => {
                    const formControl = fixture.componentInstance.control;
                    const options = fixture.componentInstance.options();

                    expect(formControl.value).toBeFalsy();

                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    (overlayContainerElement.querySelectorAll('kbq-option')[3] as HTMLElement).click();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    expect(formControl.value).toBe(options[3].value);

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    expect(formControl.value).toBe(options[4].value);
                });

                it('should select options via LEFT/RIGHT arrow keys on a closed select', async () => {
                    const formControl = fixture.componentInstance.control;
                    const options = fixture.componentInstance.options();

                    expect(formControl.value).toBeFalsy();

                    dispatchKeyboardEvent(select, 'keydown', RIGHT_ARROW);

                    expect(options[0].selected).toBe(true);

                    expect(formControl.value).toBe(options[0].value);

                    dispatchKeyboardEvent(select, 'keydown', RIGHT_ARROW);
                    dispatchKeyboardEvent(select, 'keydown', RIGHT_ARROW);

                    // Note that the third option is skipped, because it is disabled.
                    expect(options[3].selected).toBe(true);

                    expect(formControl.value).toBe(options[3].value);

                    dispatchKeyboardEvent(select, 'keydown', LEFT_ARROW);
                    await vi.runOnlyPendingTimersAsync();

                    expect(options[1].selected).toBe(true);

                    expect(formControl.value).toBe(options[1].value);
                });

                it('should open a single-selection select using ALT + DOWN_ARROW', async () => {
                    const { control: formControl, select: selectInput } = fixture.componentInstance;
                    const selectInstance = selectInput();

                    expect(selectInstance.panelOpen).toBe(false);

                    expect(formControl.value).toBeFalsy();

                    const event = createKeyboardEvent('keydown', DOWN_ARROW);

                    Object.defineProperty(event, 'altKey', { get: () => true });

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();

                    expect(selectInstance.panelOpen).toBe(true);

                    expect(formControl.value).toBeFalsy();
                });

                it('should open a single-selection select using ALT + UP_ARROW', async () => {
                    const { control: formControl, select: selectInput } = fixture.componentInstance;
                    const selectInstance = selectInput();

                    expect(selectInstance.panelOpen).toBe(false);

                    expect(formControl.value).toBeFalsy();

                    const event = createKeyboardEvent('keydown', UP_ARROW);

                    Object.defineProperty(event, 'altKey', { get: () => true });

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();

                    expect(selectInstance.panelOpen).toBe(true);

                    expect(formControl.value).toBeFalsy();
                });

                it('should should close when pressing ALT + DOWN_ARROW', async () => {
                    const { select: selectInput } = fixture.componentInstance;
                    const selectInstance = selectInput();

                    selectInstance.open();

                    expect(selectInstance.panelOpen).toBe(true);

                    const event = createKeyboardEvent('keydown', DOWN_ARROW);

                    Object.defineProperty(event, 'altKey', { get: () => true });

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();

                    expect(selectInstance.panelOpen).toBe(false);

                    expect(event.defaultPrevented).toBe(true);
                });

                it('should should close when pressing ALT + UP_ARROW', async () => {
                    const { select: selectInput } = fixture.componentInstance;
                    const selectInstance = selectInput();

                    selectInstance.open();

                    expect(selectInstance.panelOpen).toBe(true);

                    const event = createKeyboardEvent('keydown', UP_ARROW);

                    Object.defineProperty(event, 'altKey', { get: () => true });

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();

                    expect(selectInstance.panelOpen).toBe(false);

                    expect(event.defaultPrevented).toBe(true);
                });

                it('should be able to select options by typing on a closed select', async () => {
                    const formControl = fixture.componentInstance.control;
                    const options = fixture.componentInstance.options();

                    expect(formControl.value).toBeFalsy();

                    dispatchEvent(select, createKeyboardEvent('keydown', 80, undefined, 'p'));
                    await vi.advanceTimersByTimeAsync(200);

                    expect(options[1].selected).toBe(true);

                    expect(formControl.value).toBe(options[1].value);

                    dispatchEvent(select, createKeyboardEvent('keydown', 69, undefined, 'e'));
                    await vi.advanceTimersByTimeAsync(200);

                    expect(options[5].selected).toBe(true);

                    expect(formControl.value).toBe(options[5].value);
                });

                it('should open the panel when pressing a vertical arrow key on a closed multiple select', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);
                    const instance = multiFixture.componentInstance;

                    multiFixture.detectChanges();
                    select = multiFixture.debugElement.query(By.css('kbq-select')).nativeElement;

                    const initialValue = instance.control.value;

                    expect(instance.select().panelOpen).toBe(false);

                    const event = dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);

                    await vi.runOnlyPendingTimersAsync();

                    expect(instance.select().panelOpen).toBe(true);

                    expect(instance.control.value).toBe(initialValue);

                    expect(event.defaultPrevented).toBe(true);
                });

                it('should open the panel when pressing a horizontal arrow key on closed multiple select', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);
                    const instance = multiFixture.componentInstance;

                    multiFixture.detectChanges();
                    select = multiFixture.debugElement.query(By.css('kbq-select')).nativeElement;

                    const initialValue = instance.control.value;

                    expect(instance.select().panelOpen).toBe(false);

                    const event = dispatchKeyboardEvent(select, 'keydown', RIGHT_ARROW);

                    await vi.runOnlyPendingTimersAsync();

                    expect(instance.select().panelOpen).toBe(true);

                    expect(instance.control.value).toBe(initialValue);

                    expect(event.defaultPrevented).toBe(true);
                });

                it('should do nothing when typing on a closed multi-select', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);
                    const instance = multiFixture.componentInstance;

                    multiFixture.detectChanges();
                    select = multiFixture.debugElement.query(By.css('kbq-select')).nativeElement;

                    const initialValue = instance.control.value;

                    expect(instance.select().panelOpen).toBe(false);

                    dispatchEvent(select, createKeyboardEvent('keydown', 80, undefined, 'p'));
                    await vi.runOnlyPendingTimersAsync();

                    expect(instance.select().panelOpen).toBe(false);

                    expect(instance.control.value).toBe(initialValue);
                });

                it('should do nothing if the key manager did not change the active item', async () => {
                    const formControl = fixture.componentInstance.control;

                    expect(formControl.value).toBeNull();

                    expect(formControl.pristine).toBe(true);

                    dispatchKeyboardEvent(select, 'keydown', 16); // Press a random key.

                    expect(formControl.value).toBeNull();

                    expect(formControl.pristine).toBe(true);
                });

                it('should continue from the selected option when the value is set programmatically', async () => {
                    const formControl = fixture.componentInstance.control;

                    formControl.setValue('eggs-5');

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    await vi.runOnlyPendingTimersAsync();

                    expect(formControl.value).toBe('pasta-6');
                    expect(fixture.componentInstance.options()[6].selected).toBe(true);
                });

                it(
                    'should not shift focus when the selected options are updated programmatically ' +
                        'in a multi select',
                    async () => {
                        fixture.destroy();

                        const multiFixture = TestBed.createComponent(MultiSelect);

                        multiFixture.detectChanges();
                        select = multiFixture.debugElement.query(By.css('kbq-select')).nativeElement;
                        multiFixture.componentInstance.select().open();
                        multiFixture.detectChanges();
                        await vi.runOnlyPendingTimersAsync();

                        const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                        options[3].focus();
                        expect(document.activeElement).toBe(options[3]);

                        multiFixture.componentInstance.control.setValue(['steak-0', 'sushi-7']);
                        multiFixture.detectChanges();
                        await vi.runOnlyPendingTimersAsync();

                        expect(document.activeElement).toBe(options[3]);
                    }
                );

                it('should not cycle through the options if the control is disabled', async () => {
                    const formControl = fixture.componentInstance.control;

                    formControl.setValue('eggs-5');
                    formControl.disable();

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    await vi.runOnlyPendingTimersAsync();

                    expect(formControl.value).toBe('eggs-5');
                });

                it('should not wrap selection after reaching the end of the options', async () => {
                    const lastOption = fixture.componentInstance.options().at(-1)!;

                    fixture.componentInstance.options().forEach(() => {
                        dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    });

                    expect(lastOption.selected).toBe(true);

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    await vi.runOnlyPendingTimersAsync();

                    expect(lastOption.selected).toBe(true);
                });

                it('should not open a multiple select when tabbing through', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);

                    multiFixture.detectChanges();
                    select = multiFixture.debugElement.query(By.css('kbq-select')).nativeElement;

                    expect(multiFixture.componentInstance.select().panelOpen).toBe(false);

                    dispatchKeyboardEvent(select, 'keydown', TAB);
                    await vi.runOnlyPendingTimersAsync();

                    expect(multiFixture.componentInstance.select().panelOpen).toBe(false);
                });

                it('should toggle the next option when pressing shift + DOWN_ARROW on a multi-select', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);
                    const event = createKeyboardEvent('keydown', DOWN_ARROW);

                    Object.defineProperty(event, 'shiftKey', { get: () => true });

                    multiFixture.detectChanges();
                    select = multiFixture.debugElement.query(By.css('kbq-select')).nativeElement;
                    multiFixture.autoDetectChanges();
                    multiFixture.detectChanges();

                    multiFixture.componentInstance.select().open();
                    multiFixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    expect(multiFixture.componentInstance.select().value()).toBeFalsy();

                    dispatchEvent(select, event);
                    expect(multiFixture.componentInstance.select().value()).toEqual(['pizza-1']);

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();

                    expect(multiFixture.componentInstance.select().value()).toEqual(['pizza-1', 'tacos-2']);
                });

                it('should toggle the previous option when pressing shift + UP_ARROW on a multi-select', async () => {
                    fixture.destroy();

                    const multiFixture = TestBed.createComponent(MultiSelect);
                    const event = createKeyboardEvent('keydown', UP_ARROW);

                    Object.defineProperty(event, 'shiftKey', { get: () => true });

                    multiFixture.detectChanges();
                    select = multiFixture.debugElement.query(By.css('kbq-select')).nativeElement;
                    multiFixture.autoDetectChanges();
                    multiFixture.detectChanges();

                    multiFixture.componentInstance.select().open();
                    multiFixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    // Move focus down first.
                    for (let i = 0; i < 5; i++) {
                        dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                        multiFixture.detectChanges();
                    }

                    expect(multiFixture.componentInstance.select().value()).toBeFalsy();

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();
                    expect(multiFixture.componentInstance.select().value()).toEqual(['chips-4']);

                    dispatchEvent(select, event);
                    await vi.runOnlyPendingTimersAsync();
                    // Panel order, not selection order.
                    expect(multiFixture.componentInstance.select().value()).toEqual(['sandwich-3', 'chips-4']);
                });

                it('should prevent the default action when pressing space', async () => {
                    const event = dispatchKeyboardEvent(select, 'keydown', SPACE);

                    await vi.runOnlyPendingTimersAsync();

                    expect(event.defaultPrevented).toBe(true);
                });

                it('should consider the selection a result of a user action when closed', async () => {
                    const option = fixture.componentInstance.options().at(0)!;
                    const spy = vi.fn();
                    const subscription = option.onSelectionChange.pipe(map((e) => e.isUserInput)).subscribe(spy);

                    dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
                    expect(spy).toHaveBeenCalledWith(true);
                    await vi.runOnlyPendingTimersAsync();

                    subscription.unsubscribe();
                });

                it('should be able to focus the select trigger', async () => {
                    document.body.focus(); // ensure that focus isn't on the trigger already

                    fixture.componentInstance.select().focus();

                    expect(document.activeElement).toBe(select);
                });

                // Multi-select focus restoration is covered by e2e.playwright-spec.ts
                // (it requires real browser focus semantics).
            });

            describe('for options', () => {
                let fixture: ComponentFixture<BasicSelect>;
                let trigger: HTMLElement;
                let options: NodeListOf<HTMLElement>;

                beforeEach(async () => {
                    fixture = TestBed.createComponent(BasicSelect);
                    fixture.detectChanges();
                    trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
                    trigger.click();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();

                    options = overlayContainerElement.querySelectorAll('kbq-option');
                });

                afterEach(() => vi.runOnlyPendingTimersAsync());

                it('should set the tabindex of each option according to disabled state', async () => {
                    expect(options[0].getAttribute('tabindex')).toEqual('0');
                    expect(options[1].getAttribute('tabindex')).toEqual('0');
                    expect(options[2].getAttribute('tabindex')).toEqual('-1');
                });
            });
        });

        describe('overlay panel', () => {
            let fixture: ComponentFixture<BasicSelect>;
            let trigger: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicSelect);
                fixture.detectChanges();
                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
                await vi.runOnlyPendingTimersAsync();
            });

            it('should not throw when attempting to open too early', () => {
                // Create component and then immediately open without running change detection
                fixture = TestBed.createComponent(BasicSelect);
                expect(() => fixture.componentInstance.select().open()).not.toThrow();
            });

            it('should open the panel when trigger is clicked', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(overlayContainerElement.textContent).toContain('Steak');
                expect(overlayContainerElement.textContent).toContain('Pizza');
                expect(overlayContainerElement.textContent).toContain('Tacos');
            });

            it('should close the panel when an item is clicked', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(overlayContainerElement.textContent).toEqual('');
                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should close the panel when a click occurs outside the panel', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                document.body.click();
                await vi.advanceTimersByTimeAsync(1);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(overlayContainerElement.textContent).toEqual('');
                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should not attempt to open a select that does not have any options', async () => {
                fixture.componentInstance.foods = [];
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                trigger.click();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should close the panel when tabbing out', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                dispatchKeyboardEvent(trigger, 'keydown', TAB);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should restore focus to the host before tabbing away', async () => {
                const select = fixture.nativeElement.querySelector('.kbq-select');

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                // Use a spy since focus can be flaky in unit tests.
                const focusSpyFn = vi.spyOn(select, 'focus');

                dispatchKeyboardEvent(trigger, 'keydown', TAB);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(focusSpyFn).toHaveBeenCalled();
            });

            it('should close when tabbing out from inside the panel', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                const panel = overlayContainerElement.querySelector('.kbq-select__panel')!;

                dispatchKeyboardEvent(panel, 'keydown', TAB);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should stop ESCAPE propagation when the panel is open so ancestor overlays are not closed', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                const event = createKeyboardEvent('keydown', ESCAPE);
                const stopPropagationSpy = vi.spyOn(event, 'stopPropagation');

                dispatchEvent(trigger, event);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
                expect(stopPropagationSpy).toHaveBeenCalled();
            });

            it('should focus the first option when pressing HOME', async () => {
                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const event = dispatchKeyboardEvent(trigger, 'keydown', HOME);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(0);
                expect(event.defaultPrevented).toBe(true);
            });

            it('should focus the last option when pressing END', async () => {
                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const event = dispatchKeyboardEvent(trigger, 'keydown', END);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(7);
                expect(event.defaultPrevented).toBe(true);
            });

            it('should be able to set extra classes on the panel', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const panel = overlayContainerElement.querySelector('.kbq-select__panel') as HTMLElement;

                expect(panel.classList).toContain('custom-one');
                expect(panel.classList).toContain('custom-two');
            });

            it('should prevent the default action when pressing SPACE on an option', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-option') as Node;
                const event = dispatchKeyboardEvent(option, 'keydown', SPACE);

                await vi.runOnlyPendingTimersAsync();

                expect(event.defaultPrevented).toBe(true);
            });

            it('should prevent the default action when pressing ENTER on an option', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-option') as Node;
                const event = dispatchKeyboardEvent(option, 'keydown', ENTER);

                await vi.runOnlyPendingTimersAsync();

                expect(event.defaultPrevented).toBe(true);
            });

            it('should be able to render options inside groups with an ng-container', async () => {
                fixture.destroy();

                const groupFixture = TestBed.createComponent(SelectWithGroupsAndNgContainer);

                groupFixture.detectChanges();
                trigger = groupFixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
                trigger.click();
                groupFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(document.querySelectorAll('.cdk-overlay-container kbq-option').length).toBeGreaterThan(0);
            });

            it(
                'should not consider itself as blurred if the trigger loses focus while the ' + 'panel is still open',
                async () => {
                    const selectElement = fixture.nativeElement.querySelector('.kbq-select');
                    const selectInstance = fixture.componentInstance.select();

                    dispatchFakeEvent(selectElement, 'focus');
                    fixture.detectChanges();

                    expect(selectInstance.focused()).toBe(true);

                    selectInstance.open();
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();
                    dispatchFakeEvent(selectElement, 'blur');
                    fixture.detectChanges();

                    expect(selectInstance.focused()).toBe(true);
                }
            );

            // With zone.js, change detection runs after every listener of the click: between the select's, which
            // opens the panel, and the form field's around it. The listener below stands in for that render.
            it('should keep the focus on the active option when the opening click reaches the form field', async () => {
                getSelectElement(fixture).addEventListener('click', () => fixture.detectChanges());

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(document.activeElement).toBe(overlayContainerElement.querySelector('kbq-option'));
            });

            it('should focus the closed select on a click on the form field container', () => {
                const container: HTMLElement = getFormFieldDebugElement(fixture).query(
                    By.css('.kbq-form-field__container')
                ).nativeElement;

                container.click();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
                expect(document.activeElement).toBe(getSelectElement(fixture));
            });

            it('should focus the select on a click on the form field container while the panel is open', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const container: HTMLElement = getFormFieldDebugElement(fixture).query(
                    By.css('.kbq-form-field__container')
                ).nativeElement;

                // A press on content that takes no focus, such as a prefix icon, moves it to the body; jsdom does not.
                (document.activeElement as HTMLElement).blur();
                container.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
                expect(document.activeElement).toBe(getSelectElement(fixture));
            });

            it('should set the width of the overlay based on the trigger', async () => {
                const triggerParent = getFormFieldDebugElement(fixture).nativeElement;

                trigger.style.width = '200px';
                triggerParent.style.width = trigger.style.width;
                fixture.detectChanges();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const pane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

                expect(pane.style.minWidth).toBe('200px');
            });
        });

        describe('disabled behavior', () => {
            it('should disable itself when control is disabled programmatically', async () => {
                const disabledFixture = TestBed.createComponent(BasicSelect);

                disabledFixture.detectChanges();

                disabledFixture.componentInstance.control.disable();
                disabledFixture.detectChanges();
                const selectHost = disabledFixture.debugElement.query(By.css('kbq-select')).nativeElement;
                const disabledTrigger = getSelectTriggerDebugElement(disabledFixture).nativeElement;

                expect(selectHost.classList).toContain('kbq-disabled');

                disabledTrigger.click();
                disabledFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(overlayContainerElement.textContent).toEqual('');
                expect(disabledFixture.componentInstance.select().panelOpen).toBe(false);

                disabledFixture.componentInstance.control.enable();
                disabledFixture.detectChanges();

                expect(selectHost.classList).not.toContain('kbq-disabled');

                disabledTrigger.click();
                disabledFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(overlayContainerElement.textContent).toContain('Steak');
                expect(disabledFixture.componentInstance.select().panelOpen).toBe(true);
            });
        });

        describe('selection logic', () => {
            let fixture: ComponentFixture<BasicSelect>;
            let trigger: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicSelect);
                fixture.detectChanges();
                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
                await vi.runOnlyPendingTimersAsync();
            });

            it('should focus the first option if no option is selected', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().keyManager.activeItemIndex).toEqual(0);
            });

            it('should select an option when it is clicked', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                let option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

                expect(option.classList).toContain('kbq-selected');
                expect(fixture.componentInstance.options().at(0)!.selected).toBe(true);
                expect(fixture.componentInstance.select().selected).toBe(fixture.componentInstance.options().at(0)!);
            });

            it('should be able to select an option using the KbqOption API', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const optionInstances = fixture.componentInstance.options();
                const optionNodes: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                optionInstances[1].select();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(optionNodes[1].classList).toContain('kbq-selected');
                expect(optionInstances[1].selected).toBe(true);
                expect(fixture.componentInstance.select().selected).toBe(optionInstances[1]);
            });

            it('should deselect other options when one is selected', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                let options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                options[0].click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                options = overlayContainerElement.querySelectorAll('kbq-option');
                expect(options[1].classList).not.toContain('kbq-selected');
                expect(options[2].classList).not.toContain('kbq-selected');

                const optionInstances = fixture.componentInstance.options();

                expect(optionInstances[1].selected).toBe(false);
                expect(optionInstances[2].selected).toBe(false);
            });

            it('should deselect other options when one is programmatically selected', async () => {
                const control = fixture.componentInstance.control;
                const foods = fixture.componentInstance.foods;

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                let options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                options[0].click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                control.setValue(foods[1].value);
                fixture.detectChanges();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                options = overlayContainerElement.querySelectorAll('kbq-option');

                expect(options[0].classList).not.toContain('kbq-selected');

                expect(options[1].classList).toContain('kbq-selected');

                const optionInstances = fixture.componentInstance.options();

                expect(optionInstances[0].selected).toBe(false);

                expect(optionInstances[1].selected).toBe(true);
            });

            it('should display the selected option in the trigger', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const value = fixture.debugElement.query(By.css('.kbq-select__matcher')).nativeElement;

                expect(value.textContent).toContain('Steak');
            });

            it('should focus the selected option if an option is selected', async () => {
                // must wait for initial writeValue promise to finish
                await vi.runOnlyPendingTimersAsync();

                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                // must wait for animation to finish
                fixture.detectChanges();
                expect(fixture.componentInstance.select().keyManager.activeItemIndex).toEqual(1);
            });

            it('should select an option that was added after initialization', async () => {
                fixture.componentInstance.foods.push({ viewValue: 'Potatoes', value: 'potatoes-8' });
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                options[8].click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();

                expect(trigger.textContent).toContain('Potatoes');
                expect(fixture.componentInstance.select().selected).toBe(fixture.componentInstance.options().at(-1)!);
            });

            it('should update the trigger when the selected option label is changed', async () => {
                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                expect(trigger.querySelector('.kbq-select__matcher-text')!.textContent!.trim()).toBe('Pizza');

                fixture.componentInstance.foods[1].viewValue = 'Calzone';
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(trigger.querySelector('.kbq-select__matcher-text')!.textContent!.trim()).toBe('Calzone');
            });

            it('should not select disabled options', async () => {
                trigger.click();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().selected).toBeUndefined();

                const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                options[2].click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(options[2].classList).not.toContain('kbq-selected');
                expect(fixture.componentInstance.select().selected).toBeUndefined();
            });

            it('should not select a disabled option on shift + click', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                // The single-selection branch toggles the clicked option through the selection model
                // just as the multiple one does, so a shift-click used to select a disabled option
                // visually while leaving the form control untouched.
                options[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();

                expect(options[2].classList).not.toContain('kbq-selected');
                expect(fixture.componentInstance.select().selected).toBeUndefined();
                expect(fixture.componentInstance.control.value).toBeFalsy();
            });

            // Regression: the single-selection branch toggled `selectionModel` directly, which marks the
            // option selected before `onSelect` reads the previous state. The "did the selection change?"
            // guard was then false, so the trigger showed the new value while the form control kept the old
            // one and nothing was emitted.
            it('should propagate a value replaced by shift + click', async () => {
                const selectionChangeSpy = vi.fn();
                const subscription = fixture.componentInstance.select().selectionChange.subscribe(selectionChangeSpy);

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                (overlayContainerElement.querySelectorAll('kbq-option')[0] as HTMLElement).click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.value).toBe('steak-0');

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                options[1].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.value).toBe('pizza-1');
                expect(fixture.componentInstance.select().selected).toBe(fixture.componentInstance.options().at(1)!);
                expect(selectionChangeSpy).toHaveBeenLastCalledWith(expect.objectContaining({ value: 'pizza-1' }));

                subscription.unsubscribe();
            });

            it('should not select options inside a disabled group', async () => {
                fixture.destroy();

                const groupFixture = TestBed.createComponent(SelectWithGroups);

                groupFixture.detectChanges();
                groupFixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
                groupFixture.detectChanges();

                const disabledGroup = overlayContainerElement.querySelectorAll('kbq-optgroup')[1];
                const options: NodeListOf<HTMLElement> = disabledGroup.querySelectorAll('kbq-option');

                options[0].click();
                groupFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(groupFixture.componentInstance.select().panelOpen).toBe(true);
                expect(options[0].classList).not.toContain('kbq-selected');
                expect(groupFixture.componentInstance.select().selected).toBeUndefined();
            });

            it('should replace the label input of a group with the projected kbq-optgroup-label', async () => {
                fixture.destroy();

                const groupFixture = TestBed.createComponent(SelectWithProjectedGroupLabel);

                groupFixture.detectChanges();
                groupFixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
                groupFixture.detectChanges();

                const group = overlayContainerElement.querySelector('kbq-optgroup')!;
                const label = group.querySelector('.kbq-optgroup-label') as HTMLElement;
                const content = group.querySelector('.kbq-optgroup-label-content') as HTMLElement;

                expect(content.closest('.kbq-optgroup-label')).toBe(label);
                expect(group.getAttribute('aria-labelledby')).toBe(label.id);
                // The `label` input the fixture also sets gives way to the projected content.
                expect(label.textContent!.replace(/\s+/g, ' ').trim()).toBe('Grass 0');
            });

            it('should update the projected label counter as options of the group are selected', async () => {
                fixture.destroy();

                const groupFixture = TestBed.createComponent(SelectWithProjectedGroupLabel);

                groupFixture.detectChanges();
                groupFixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
                groupFixture.detectChanges();

                const group = overlayContainerElement.querySelector('kbq-optgroup')!;
                const counter = () => (group.querySelector('.count') as HTMLElement).textContent!.trim();
                const options: NodeListOf<HTMLElement> = group.querySelectorAll('kbq-option');

                expect(counter()).toBe('0');

                options[0].click();
                groupFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(counter()).toBe('1');

                options[1].click();
                groupFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(counter()).toBe('2');
                expect(groupFixture.componentInstance.control.value).toEqual(['bulbasaur-0', 'oddish-1']);
            });

            it('should not throw if triggerValue accessed with no selected value', async () => {
                expect(() => fixture.componentInstance.select().triggerValue).not.toThrow();
            });

            it('should emit to `optionSelectionChanges` when an option is selected', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const spy = vi.fn();
                const subscription = fixture.componentInstance.select().optionSelectionChanges.subscribe(spy);
                const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(spy).toHaveBeenCalledWith(expect.any(KbqOptionSelectionChange));

                subscription.unsubscribe();
            });

            it('should handle accessing `optionSelectionChanges` before the options are initialized', async () => {
                fixture.destroy();
                fixture = TestBed.createComponent(BasicSelect);

                const spy = vi.fn();
                let subscription: Subscription;

                expect(fixture.componentInstance.select().options.length).toBe(0);
                expect(() => {
                    subscription = fixture.componentInstance.select().optionSelectionChanges.subscribe(spy);
                }).not.toThrow();

                fixture.detectChanges();
                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();

                expect(spy).toHaveBeenCalledWith(expect.any(KbqOptionSelectionChange));

                subscription!.unsubscribe();
            });

            it('should focus itself after list closed by KeyBoard events', async () => {
                const closeAndFocusKeys: number[] = [TAB, ESCAPE, DOWN_ARROW, UP_ARROW];
                const selectInstance = fixture.componentInstance.select();
                const focusSpyFn = vi.spyOn(selectInstance, 'focus');

                for (const keyCode of closeAndFocusKeys) {
                    trigger.click();
                    fixture.detectChanges();

                    const option: HTMLElement = overlayContainerElement.querySelector('.kbq-option.kbq-active')!;
                    const keyBoardEvent: KeyboardEvent = createKeyboardEvent('keydown', keyCode, option);

                    Object.defineProperties(keyBoardEvent, {
                        altKey: { get: () => true }
                    });

                    dispatchEvent(option, keyBoardEvent);

                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();
                }

                expect(focusSpyFn).toHaveBeenCalledTimes(closeAndFocusKeys.length);
            });
        });

        describe('forms integration', () => {
            let fixture: ComponentFixture<BasicSelect>;
            let trigger: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicSelect);
                fixture.detectChanges();
                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
                await vi.runOnlyPendingTimersAsync();
            });

            it('should take an initial view value with reactive forms', async () => {
                fixture.componentInstance.control = new UntypedFormControl('pizza-1');
                fixture.detectChanges();

                const value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

                expect(value.nativeElement.textContent).toContain('Pizza');

                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options = overlayContainerElement.querySelectorAll('kbq-option');

                expect(options[1].classList).toContain('kbq-selected');
            });

            it('should set the view value from the form', async () => {
                let value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

                expect(value.nativeElement.textContent.trim()).toBe('Food');

                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                value = fixture.debugElement.query(By.css('.kbq-select__matcher'));
                expect(value.nativeElement.textContent).toContain('Pizza');

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options = overlayContainerElement.querySelectorAll('kbq-option');

                expect(options[1].classList).toContain('kbq-selected');
            });

            it('should follow the value the form control writes', () => {
                fixture.componentInstance.control.setValue('pizza-1');

                expect(fixture.componentInstance.select().value()).toBe('pizza-1');

                fixture.componentInstance.control.setValue(null);

                expect(fixture.componentInstance.select().value()).toBeNull();
            });

            it('should update the form value when the view changes', async () => {
                expect(fixture.componentInstance.control.value).toEqual(null);

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.value).toEqual('steak-0');
            });

            it('should clear the selection when a nonexistent option value is selected', async () => {
                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                fixture.componentInstance.control.setValue('gibberish');
                fixture.detectChanges();

                const value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

                expect(value.nativeElement.textContent.trim()).toBe('Food');

                expect(trigger.textContent).not.toContain('Pizza');

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options = overlayContainerElement.querySelectorAll('kbq-option');

                expect(options[1].classList).not.toContain('kbq-selected');
            });

            it('should clear the selection when the control is reset', async () => {
                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                fixture.componentInstance.control.reset();
                fixture.detectChanges();

                const value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

                expect(value.nativeElement.textContent.trim()).toBe('Food');

                expect(trigger.textContent).not.toContain('Pizza');

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options = overlayContainerElement.querySelectorAll('kbq-option');

                expect(options[1].classList).not.toContain('kbq-selected');
            });

            it('should set the control to touched when the select is blurred', async () => {
                expect(fixture.componentInstance.control.touched).toEqual(false);

                trigger.click();
                dispatchFakeEvent(trigger, 'blur');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.touched).toEqual(false);

                document.body.click();
                await vi.advanceTimersByTimeAsync(1);
                dispatchFakeEvent(trigger, 'blur');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.touched).toEqual(true);
            });

            it('should set the control to touched when the panel is closed', async () => {
                expect(fixture.componentInstance.control.touched).toBe(false);

                trigger.click();
                dispatchFakeEvent(trigger, 'blur');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.touched).toBe(false);

                fixture.componentInstance.select().close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.touched).toBe(true);
            });

            it('should not set touched when a disabled select is touched', async () => {
                expect(fixture.componentInstance.control.touched).toBe(false);

                fixture.componentInstance.control.disable();
                dispatchFakeEvent(trigger, 'blur');

                expect(fixture.componentInstance.control.touched).toBe(false);
            });

            it('should set the control to dirty when the select value changes in DOM', async () => {
                expect(fixture.componentInstance.control.dirty).toEqual(false);

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

                option.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.dirty).toEqual(true);
            });

            it('should not set the control to dirty when the value changes programmatically', async () => {
                expect(fixture.componentInstance.control.dirty).toEqual(false);

                fixture.componentInstance.control.setValue('pizza-1');

                expect(fixture.componentInstance.control.dirty).toEqual(false);
                await vi.runOnlyPendingTimersAsync();
            });

            // Following the written value, the closed select moves its active option onto it, which its
            // arrow-key handling must not take for a selection of the user.
            it('should not report a value the form writes as a selection of the user', async () => {
                const option = fixture.componentInstance.options().at(1)!;
                const spy = vi.fn();
                const subscription = option.onSelectionChange.pipe(map((e) => e.isUserInput)).subscribe(spy);

                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                subscription.unsubscribe();

                expect(option.selected).toBe(true);
                expect(spy).not.toHaveBeenCalledWith(true);
            });
        });

        describe('Clear value', () => {
            let fixture: ComponentFixture<BasicSelect>;
            let cleaner: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicSelect);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            });

            it('should reset selection on clear', async () => {
                fixture.componentInstance.control = new UntypedFormControl('pizza-1');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

                expect(value.nativeElement.textContent).toContain('Pizza');

                cleaner = fixture.debugElement.query(By.directive(KbqCleaner)).nativeElement;
                cleaner.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(value.nativeElement.textContent).toContain('Food');
            });

            it('should update FormControl value to null after clear on single select', async () => {
                fixture.componentInstance.control = new UntypedFormControl('pizza-1');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.value).toBe('pizza-1');

                cleaner = fixture.debugElement.query(By.directive(KbqCleaner)).nativeElement;
                cleaner.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.value).toBeUndefined();
            });

            it('should discover cleaner by component type without a template reference', async () => {
                const cleanerFixture = TestBed.createComponent(SelectWithCleanerWithoutTemplateRef);

                cleanerFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                cleanerFixture.componentInstance.control.setValue('pizza');
                cleanerFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const cleaner = cleanerFixture.debugElement.query(By.directive(KbqCleaner));

                expect(cleanerFixture.debugElement.query(By.directive(KbqCleaner))).not.toBeNull();
                expect(cleaner).not.toBeNull();
                cleaner.nativeElement.click();
                cleanerFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(cleanerFixture.componentInstance.control.value).toBeUndefined();
            });
        });

        describe('Clear value — multiple select', () => {
            let multiFixture: ComponentFixture<MultiSelectWithCleaner>;

            beforeEach(async () => {
                multiFixture = TestBed.createComponent(MultiSelectWithCleaner);
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                multiFixture.detectChanges();
            });

            it('should update FormControl value to empty array after clear', async () => {
                expect(multiFixture.componentInstance.control.value).toEqual(['steak-0', 'pizza-1']);

                const multiCleaner = multiFixture.debugElement.query(By.directive(KbqCleaner)).nativeElement;

                multiCleaner.click();
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(multiFixture.componentInstance.control.value).toEqual([]);
            });

            it('should deselect all options visually after clear', async () => {
                multiFixture.componentInstance.select().open();
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const optionsBefore = Array.from(
                    overlayContainerElement.querySelectorAll('kbq-option')
                ) as HTMLElement[];

                expect(optionsBefore.filter((o) => o.classList.contains('kbq-selected')).length).toBe(2);

                multiFixture.componentInstance.select().close();
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                multiFixture.debugElement.query(By.directive(KbqCleaner)).nativeElement.click();
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                multiFixture.componentInstance.select().open();
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const optionsAfter = Array.from(
                    overlayContainerElement.querySelectorAll('kbq-option')
                ) as HTMLElement[];

                expect(optionsAfter.filter((o) => o.classList.contains('kbq-selected')).length).toBe(0);
            });

            it('should leave disabled options selected', async () => {
                multiFixture.componentInstance.disabledOptions = ['pizza-1'];
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                multiFixture.debugElement.query(By.directive(KbqCleaner)).nativeElement.click();
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(multiFixture.componentInstance.control.value).toEqual(['pizza-1']);
            });

            it('should keep a disabled option checked in the panel after clear', async () => {
                multiFixture.componentInstance.disabledOptions = ['pizza-1'];
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                multiFixture.debugElement.query(By.directive(KbqCleaner)).nativeElement.click();
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                multiFixture.componentInstance.select().open();
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const selected = Array.from(overlayContainerElement.querySelectorAll('kbq-option')).filter((option) =>
                    option.classList.contains('kbq-selected')
                );

                expect(selected.length).toBe(1);
                expect(selected[0].textContent).toContain('Pizza');
            });

            it('should hide the cleaner once only disabled options are left', async () => {
                const fixture = TestBed.createComponent(MultiSelectWithCleaner);

                fixture.componentInstance.disabledOptions = ['pizza-1'];
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(fixture.nativeElement.querySelector('.kbq-select__cleaner')).not.toBeNull();

                fixture.debugElement.query(By.directive(KbqCleaner)).nativeElement.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.value).toEqual(['pizza-1']);
                expect(fixture.componentInstance.select().canShowCleaner).toBe(false);
                expect(fixture.nativeElement.querySelector('.kbq-select__cleaner')).toBeNull();
            });

            it('should leave the value alone when every selected option is disabled', async () => {
                multiFixture.componentInstance.disabledOptions = ['steak-0', 'pizza-1'];
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                multiFixture.componentInstance.select().clear();
                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(multiFixture.componentInstance.control.value).toEqual(['steak-0', 'pizza-1']);
            });
        });

        describe('Clear value — clearPredicate', () => {
            let fixture: ComponentFixture<MultiSelectWithClearPredicate>;

            const clear = async () => {
                fixture.debugElement.query(By.directive(KbqCleaner)).nativeElement.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            };

            beforeEach(async () => {
                fixture = TestBed.createComponent(MultiSelectWithClearPredicate);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();
            });

            it('should clear the disabled option when the predicate accepts it', async () => {
                await clear();

                expect(fixture.componentInstance.control.value).toEqual([]);
            });

            it('should clear only what the predicate accepts', async () => {
                fixture.componentInstance.clearPredicate = ({ value }) => value === 'steak-0';
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                await clear();

                expect(fixture.componentInstance.control.value).toEqual(['pizza-1']);
            });

            it('should keep everything selected when the predicate throws', async () => {
                const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

                fixture.componentInstance.clearPredicate = () => {
                    throw new Error('boom');
                };

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                fixture.componentInstance.select().clear();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.control.value).toEqual(['steak-0', 'pizza-1']);
                expect(warn).toHaveBeenCalled();
            });

            it('should throw when the predicate is not a function', () => {
                const nonFunctionFixture = TestBed.createComponent(MultiSelectWithClearPredicate);

                nonFunctionFixture.componentInstance.clearPredicate = 'nope' as never;

                expect(() => nonFunctionFixture.detectChanges()).toThrow();
            });

            it('should take the predicate from KBQ_SELECT_OPTIONS', async () => {
                TestBed.resetTestingModule();
                TestBed.configureTestingModule({
                    imports: [MultiSelectWithCleaner],
                    providers: [kbqSelectOptionsProvider({ clearPredicate: () => true })]
                });

                const diFixture = TestBed.createComponent(MultiSelectWithCleaner);

                diFixture.componentInstance.disabledOptions = ['pizza-1'];
                diFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                diFixture.detectChanges();

                diFixture.debugElement.query(By.directive(KbqCleaner)).nativeElement.click();
                diFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(diFixture.componentInstance.control.value).toEqual([]);
            });
        });

        describe('keyboard scrolling', () => {
            let fixture: ComponentFixture<BasicSelect>;
            let host: HTMLElement;
            let panel: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicSelect);

                fixture.componentInstance.foods = [];

                for (let i = 0; i < 30; i++) {
                    fixture.componentInstance.foods.push({ value: `value-${i}`, viewValue: `Option ${i}` });
                }

                fixture.detectChanges();
                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                host = fixture.debugElement.query(By.css('kbq-select')).nativeElement;
                panel = overlayContainerElement.querySelector('.kbq-select__content') as HTMLElement;
            });

            it('should not scroll to options that are completely in the view', async () => {
                const initialScrollPosition = panel.scrollTop;

                [1, 2, 3].forEach(() => {
                    dispatchKeyboardEvent(host, 'keydown', DOWN_ARROW);
                });
                await vi.runOnlyPendingTimersAsync();

                expect(panel.scrollTop).toBe(initialScrollPosition);
            });

            it('should scroll down to the active option', async () => {
                for (let i = 0; i < 15; i++) {
                    dispatchKeyboardEvent(host, 'keydown', DOWN_ARROW);
                    await vi.runOnlyPendingTimersAsync();
                }

                // In JSDOM scroll behavior is not simulated, so we verify the correct option is active
                expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(15);
            });

            it('should scroll up to the active option', async () => {
                // Scroll to the bottom.
                for (let i = 0; i < fixture.componentInstance.foods.length; i++) {
                    dispatchKeyboardEvent(host, 'keydown', DOWN_ARROW);
                    await vi.runOnlyPendingTimersAsync();
                }

                for (let i = 0; i < 20; i++) {
                    dispatchKeyboardEvent(host, 'keydown', UP_ARROW);
                    await vi.runOnlyPendingTimersAsync();
                }

                expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(9);
            });

            it('should skip option group labels', async () => {
                fixture.destroy();

                const groupFixture = TestBed.createComponent(SelectWithGroups);

                groupFixture.detectChanges();
                groupFixture.componentInstance.select().open();
                groupFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                host = groupFixture.debugElement.query(By.css('kbq-select')).nativeElement;

                for (let i = 0; i < 5; i++) {
                    dispatchKeyboardEvent(host, 'keydown', DOWN_ARROW);
                }

                await vi.runOnlyPendingTimersAsync();

                // Note that we press down 5 times, but it will skip
                // 3 options because the second group is disabled.
                expect(groupFixture.componentInstance.select().keyManager.activeItemIndex).toBe(8);
            });

            it('should scroll to the top when pressing HOME', async () => {
                for (let i = 0; i < 20; i++) {
                    dispatchKeyboardEvent(host, 'keydown', DOWN_ARROW);
                    fixture.detectChanges();
                    await vi.runOnlyPendingTimersAsync();
                }

                expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBeGreaterThan(0);

                dispatchKeyboardEvent(host, 'keydown', HOME);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(0);
            });

            it('should scroll to the bottom of the panel when pressing END', async () => {
                dispatchKeyboardEvent(host, 'keydown', END);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(29);
            });

            it('should scroll to the active option when typing', async () => {
                const LETTER_KEY_DEBOUNCE_INTERVAL = 200;

                for (let i = 0; i < 15; i++) {
                    // Press the letter 'o' 15 times since all the options are named 'Option <index>'
                    dispatchEvent(host, createKeyboardEvent('keydown', 79, undefined, 'o'));
                    fixture.detectChanges();
                    await vi.advanceTimersByTimeAsync(LETTER_KEY_DEBOUNCE_INTERVAL);
                }

                await vi.runOnlyPendingTimersAsync();

                // Each 'o' press cycles to the next matching option
                expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(15);
            });
        });

        describe('Events', () => {
            let fixture: ComponentFixture<BasicEvents>;
            let trigger: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(BasicEvents);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            });

            it('should fire openedChange event on open select', async () => {
                expect(fixture.componentInstance.openedChangeListener).not.toHaveBeenCalled();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.openedChangeListener).toHaveBeenCalledWith(true);
            });

            it('should fire openedChange event on close select', async () => {
                expect(fixture.componentInstance.openedChangeListener).not.toHaveBeenCalled();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.openedChangeListener).toHaveBeenNthCalledWith(1, true);

                document.body.click();
                await vi.advanceTimersByTimeAsync(1);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.openedChangeListener).toHaveBeenCalledTimes(2);
                expect(fixture.componentInstance.openedChangeListener).toHaveBeenNthCalledWith(2, false);
            });

            it('should fire opened event on open select', async () => {
                expect(fixture.componentInstance.openedListener).not.toHaveBeenCalled();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.openedListener).toHaveBeenCalled();
            });

            it('should fire closed event on close select', async () => {
                expect(fixture.componentInstance.closedListener).not.toHaveBeenCalled();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.closedListener).not.toHaveBeenCalled();

                document.body.click();
                await vi.advanceTimersByTimeAsync(1);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.closedListener).toHaveBeenCalled();
            });
        });
    });

    describe('with ngModel', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([NgModelSelect]);
        });

        it('should hide the placeholder text while disabled', async () => {
            const NBSP = '\u00A0';
            const fixture = TestBed.createComponent(NgModelSelect);

            fixture.componentInstance.isDisabled = true;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const placeholder = fixture.debugElement.query(By.css('.kbq-select__placeholder')).nativeElement;

            expect(placeholder.textContent.trim()).toBe('');
            expect(placeholder.textContent).toContain(NBSP);

            fixture.componentInstance.isDisabled = false;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(placeholder.textContent.trim()).toBe('Food');
        });

        it('should disable itself when control is disabled using the property', async () => {
            const fixture = TestBed.createComponent(NgModelSelect);

            fixture.detectChanges();

            fixture.componentInstance.isDisabled = true;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            fixture.detectChanges();
            const trigger = getSelectTriggerDebugElement(fixture).nativeElement;
            const selectHost = fixture.debugElement.query(By.css('kbq-select')).nativeElement;

            expect(selectHost.classList).toContain('kbq-disabled');

            trigger.click();
            fixture.detectChanges();

            expect(overlayContainerElement.textContent).toEqual('');
            expect(fixture.componentInstance.select().panelOpen).toBe(false);

            fixture.componentInstance.isDisabled = false;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            fixture.detectChanges();
            expect(selectHost.classList).not.toContain('kbq-disabled');

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.textContent).toContain('Steak');
            expect(fixture.componentInstance.select().panelOpen).toBe(true);
        });
    });

    describe('with ngIf', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([NgIfSelect]);
        });

        it('should handle nesting in an ngIf', async () => {
            const fixture = TestBed.createComponent(NgIfSelect);

            fixture.detectChanges();

            fixture.componentInstance.isShowing = true;
            fixture.detectChanges();

            const trigger = getSelectTriggerDebugElement(fixture).nativeElement;
            const triggerParent = getFormFieldDebugElement(fixture).nativeElement;

            trigger.style.width = '300px';
            triggerParent.style.width = trigger.style.width;
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const value = fixture.debugElement.query(By.css('.kbq-select__matcher'));

            expect(value.nativeElement.textContent).toContain('Pizza');

            const pane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

            // JSDOM doesn't compute layout from inline styles via getBoundingClientRect,
            // so we verify the pane has a reasonable minWidth set (≥ default panelMinWidth of 200)
            expect(parseInt(pane.style.minWidth)).toBeGreaterThanOrEqual(200);

            expect(fixture.componentInstance.select().panelOpen).toBe(true);
            expect(overlayContainerElement.textContent).toContain('Steak');
            expect(overlayContainerElement.textContent).toContain('Pizza');
            expect(overlayContainerElement.textContent).toContain('Tacos');
        });
    });

    describe('when initially hidden', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([BasicSelectInitiallyHidden]);
        });

        it('should set the width of the overlay if the element was hidden initially', async () => {
            const fixture = TestBed.createComponent(BasicSelectInitiallyHidden);

            fixture.detectChanges();
            const trigger = getSelectTriggerDebugElement(fixture).nativeElement;
            const triggerParent = getFormFieldDebugElement(fixture).nativeElement;

            trigger.style.width = '200px';
            triggerParent.style.width = trigger.style.width;
            fixture.componentInstance.isVisible = true;
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const pane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

            expect(pane.style.minWidth).toBe('200px');
        });
    });

    describe('with no placeholder', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([BasicSelectNoPlaceholder]);
        });

        it('should set the width of the overlay if there is no placeholder', async () => {
            const fixture = TestBed.createComponent(BasicSelectNoPlaceholder);

            fixture.detectChanges();
            const trigger = getSelectTriggerDebugElement(fixture).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const pane = overlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

            expect(parseInt(pane.style.minWidth as string)).toBeGreaterThan(0);
        });
    });

    describe('Ctrl+A with search (multiple)', () => {
        let fixture: ComponentFixture<MultipleSelectWithSearch>;
        let testInstance: MultipleSelectWithSearch;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultipleSelectWithSearch]);
            fixture = TestBed.createComponent(MultipleSelectWithSearch);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();

            testInstance.select().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        const getSearchInput = (): HTMLInputElement =>
            fixture.debugElement.query(By.css('.search-input')).nativeElement;

        const pressCtrlA = (target: HTMLElement) => {
            const event = createKeyboardEvent('keydown', A);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(target, event);
            fixture.detectChanges();
        };

        const allOptionsSelected = (): boolean =>
            testInstance
                .select()
                .options.toArray()
                .every((o) => o.selected);
        const anyOptionSelected = (): boolean =>
            testInstance
                .select()
                .options.toArray()
                .some((o) => o.selected);

        it('should select all options when the search field is empty', () => {
            const input = getSearchInput();

            input.value = '';

            pressCtrlA(input);

            expect(allOptionsSelected()).toBe(true);
        });

        it('should select the search text (not options) when the text is only partially selected', () => {
            const input = getSearchInput();
            const onSelectAll = vi.fn();

            testInstance.select().onSelectAll.subscribe(onSelectAll);

            input.value = 'Th';
            input.setSelectionRange(0, 1);

            pressCtrlA(input);

            expect(input.selectionStart).toBe(0);
            expect(input.selectionEnd).toBe(input.value.length);
            expect(anyOptionSelected()).toBe(false);
            expect(onSelectAll).not.toHaveBeenCalled();
        });

        it('should select all options when the search text is already fully selected', () => {
            const input = getSearchInput();

            input.value = 'Th';
            input.setSelectionRange(0, input.value.length);

            pressCtrlA(input);

            expect(allOptionsSelected()).toBe(true);
        });
    });

    describe('with search', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([SelectWithSearch]);
        });

        let fixture: ComponentFixture<SelectWithSearch>;
        let trigger: HTMLElement;

        beforeEach(async () => {
            fixture = TestBed.createComponent(SelectWithSearch);
            fixture.detectChanges();
            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        it('should have search input', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.debugElement.query(By.css('input'))).toBeTruthy();
        });

        it('should turn browser autocomplete off on the search input', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const input: HTMLInputElement = fixture.debugElement.query(By.css('input')).nativeElement;

            expect(input.getAttribute('autocomplete')).toBe('off');
        });

        it('should focus search again when reopened before exit finishes', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select();
            const opened = vi.fn();

            select.openedChange.subscribe(opened);
            const input = fixture.debugElement.query(By.css('input')).nativeElement as HTMLInputElement;
            const panel = overlayContainerElement.querySelector<HTMLElement>('.kbq-select__panel')!;
            let finish!: () => void;
            const finished = new Promise<void>((resolve) => (finish = resolve));

            panel.getAnimations = () => [{ finished } as unknown as Animation];
            dispatchKeyboardEvent(input, 'keydown', ESCAPE);
            fixture.detectChanges();
            expect(select.panelOpen).toBe(false);
            expect(panel.isConnected).toBe(true);

            dispatchKeyboardEvent(trigger, 'keydown', ENTER);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();

            finish();
            await vi.advanceTimersByTimeAsync(500);
            fixture.detectChanges();

            expect(select.panelOpen).toBe(true);
            expect(document.activeElement).toBe(fixture.debugElement.query(By.css('input')).nativeElement);
            expect(opened).not.toHaveBeenCalled();
        });

        it('should focus search field after open', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const input = fixture.debugElement.query(By.css('input')).nativeElement;

            expect(input).toBe(document.activeElement);
        });

        it('should search', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            fixture.componentInstance.searchCtrl.setValue('lu');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const optionsTexts = fixture.debugElement
                .queryAll(By.css('kbq-option'))
                .map((el) => el.nativeElement.textContent.trim());

            expect(optionsTexts).toEqual(['Kaluga', 'Luga']);
        });

        it('should clear search by esc', () => {
            trigger.click();
            fixture.detectChanges();

            fixture.componentInstance.searchCtrl.setValue('lu');
            fixture.detectChanges();

            const inputElement = fixture.debugElement.query(By.css('input')).nativeElement;

            dispatchKeyboardEvent(inputElement, 'keydown', ESCAPE);
            fixture.detectChanges();

            expect(inputElement.value).toBe('');
        });

        it('should close list by esc if input is empty', () => {
            trigger.click();
            fixture.detectChanges();

            const inputElementDebug = fixture.debugElement.query(By.css('input'));

            dispatchKeyboardEvent(inputElementDebug.nativeElement, 'keydown', ESCAPE);

            fixture.detectChanges();

            const selectInstance = fixture.componentInstance.select();

            expect(selectInstance.panelOpen).toBe(false);
        });

        it('should hide search if options count less than threshold', async () => {
            const { componentInstance } = fixture;

            componentInstance.minOptionsThreshold = 4;
            componentInstance.options$ = of(Array.from({ length: 3 }).map((_, i) => `Text ${i}`));
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.debugElement.query(By.css('input'))).toBeFalsy();
        });

        it('should show search if options count more than threshold', async () => {
            const { componentInstance } = fixture;

            componentInstance.minOptionsThreshold = 2;
            componentInstance.options$ = of(Array.from({ length: 3 }).map((_, i) => `Text ${i}`));
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.debugElement.query(By.css('input'))).toBeTruthy();
        });

        it('should not hide search field if options filtered via search', async () => {
            const { componentInstance } = fixture;

            componentInstance.minOptionsThreshold = 3;
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            componentInstance.searchCtrl.setValue(OPTIONS[0]);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options = fixture.debugElement.queryAll(By.css('kbq-option'));

            expect(options.length).toBe(1);
            expect(fixture.debugElement.query(By.css('input'))).toBeTruthy();
        });

        it('should highlight the only remaining option as active when search filters to a single item', async () => {
            const { componentInstance } = fixture;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            componentInstance.searchCtrl.setValue('Almetyevsk');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();

            const options = fixture.debugElement.queryAll(By.css('kbq-option'));

            expect(options.length).toBe(1);
            expect(componentInstance.select().keyManager.activeItem?.viewValue).toBe('Almetyevsk');

            const activeOption = overlayContainerElement.querySelector('kbq-option.kbq-active');

            expect(activeOption).toBeTruthy();
            expect(activeOption!.textContent!.trim()).toBe('Almetyevsk');
        });

        it('should re-activate the first option when the previously active option is filtered out', async () => {
            const { componentInstance } = fixture;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            componentInstance.searchCtrl.setValue('Almetyevsk');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();

            const select = componentInstance.select();

            expect(select.keyManager.activeItem?.viewValue).toBe('Almetyevsk');

            componentInstance.searchCtrl.setValue('Anapa');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();

            const options = fixture.debugElement.queryAll(By.css('kbq-option'));

            expect(options.length).toBe(1);
            expect(select.keyManager.activeItem?.viewValue).toBe('Anapa');

            const activeOption = overlayContainerElement.querySelector('kbq-option.kbq-active');

            expect(activeOption).toBeTruthy();
            expect(activeOption!.textContent!.trim()).toBe('Anapa');
        });

        it('should NOT reset active option when filter still includes it', async () => {
            const { componentInstance } = fixture;
            const select = fixture.debugElement.query(By.css('kbq-select')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            // Navigate down to "Almetyevsk" (second option in OPTIONS).
            dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const selectValue = componentInstance.select();

            expect(selectValue.keyManager.activeItem?.viewValue).toBe('Almetyevsk');

            // Filter that still includes "Almetyevsk" (substring 'Al' is unique to Almetyevsk
            // among the city options).
            componentInstance.searchCtrl.setValue('Al');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();

            // The active item should remain "Almetyevsk", not be reset to the first option.
            expect(selectValue.keyManager.activeItem?.viewValue).toBe('Almetyevsk');
        });

        it('should focus the active option when ArrowDown does not change the index (boundary)', async () => {
            const { componentInstance } = fixture;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            componentInstance.searchCtrl.setValue('Almetyevsk');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();

            const activeItem = componentInstance.select().keyManager.activeItem!;

            expect(activeItem).toBeTruthy();

            const focusSpy = vi.spyOn(activeItem, 'focus');
            const inputElement = fixture.debugElement.query(By.css('input')).nativeElement;

            dispatchKeyboardEvent(inputElement, 'keydown', DOWN_ARROW);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(focusSpy).toHaveBeenCalled();
        });

        describe('described to assistive technology', () => {
            const open = async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();
            };

            const filter = async (query: string) => {
                fixture.componentInstance.searchCtrl.setValue(query);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                await vi.advanceTimersByTimeAsync(1);
                fixture.detectChanges();
            };

            const getSearchInput = (): HTMLInputElement => fixture.debugElement.query(By.css('input')).nativeElement;
            const getHighlightedOption = () => overlayContainerElement.querySelector('kbq-option.kbq-active')!;

            it('should make the search field a combobox of the option list', async () => {
                await open();

                const input = getSearchInput();

                expect(input.getAttribute('role')).toBe('combobox');
                expect(input.getAttribute('aria-expanded')).toBe('true');
                expect(input.getAttribute('aria-haspopup')).toBe('listbox');
                expect(input.getAttribute('aria-autocomplete')).toBe('list');
                expect(input.getAttribute('aria-controls')).toBe(
                    overlayContainerElement.querySelector('[role="listbox"]')!.id
                );
            });

            it('should point aria-activedescendant at the option the arrow keys highlight', async () => {
                await open();

                const input = getSearchInput();

                expect(input.getAttribute('aria-activedescendant')).toBe(getHighlightedOption().id);

                dispatchKeyboardEvent(input, 'keydown', DOWN_ARROW);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getHighlightedOption().textContent!.trim()).toBe('Almetyevsk');
                expect(input.getAttribute('aria-activedescendant')).toBe(getHighlightedOption().id);
                expect(document.activeElement).toBe(input);
            });

            it('should move aria-activedescendant to the option the search highlights', async () => {
                await open();
                await filter('Anapa');

                expect(getHighlightedOption().textContent!.trim()).toBe('Anapa');
                expect(getSearchInput().getAttribute('aria-activedescendant')).toBe(getHighlightedOption().id);
            });

            it('should drop aria-activedescendant when the search leaves no options', async () => {
                await open();
                await filter('No such city');

                expect(overlayContainerElement.querySelector('kbq-option')).toBeNull();
                expect(getSearchInput().hasAttribute('aria-activedescendant')).toBe(false);
            });

            it('should name a search field that has no name of its own', async () => {
                await open();

                expect(getSearchInput().getAttribute('aria-label')).toBe(ruRULocaleData.a11y.search);
            });

            it('should leave the name of the search field to its placeholder', async () => {
                await open();

                fixture.componentInstance.select().search()!.setPlaceholder('City');
                fixture.detectChanges();

                expect(getSearchInput().hasAttribute('aria-label')).toBe(false);
            });
        });
    });

    describe('with a selectionChange event handler', () => {
        let fixture: ComponentFixture<SelectWithChangeEvent>;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqSelectTestingModule([SelectWithChangeEvent]);

            fixture = TestBed.createComponent(SelectWithChangeEvent);
            fixture.detectChanges();
            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        it('should emit an event when the selected option has changed', async () => {
            trigger.click();
            fixture.detectChanges();

            (overlayContainerElement.querySelector('kbq-option') as HTMLElement).click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.changeListener).toHaveBeenCalled();
        });

        it('should not emit multiple change events for the same option', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelector('kbq-option') as HTMLElement).click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            // Reopen and click the same (already selected) option — no new change event expected
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelector('kbq-option') as HTMLElement).click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.changeListener).toHaveBeenCalledTimes(1);
        });

        it('should only emit one event when pressing arrow keys on closed select', async () => {
            const select = fixture.debugElement.query(By.css('kbq-select')).nativeElement;

            dispatchKeyboardEvent(select, 'keydown', DOWN_ARROW);
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.changeListener).toHaveBeenCalledTimes(1);
        });
    });

    describe('with multiple kbq-select elements in one view', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([ManySelects]);
        });

        let fixture: ComponentFixture<ManySelects>;
        let triggers: DebugElement[];
        let options: NodeListOf<HTMLElement>;

        beforeEach(async () => {
            fixture = TestBed.createComponent(ManySelects);
            fixture.detectChanges();
            triggers = fixture.debugElement.queryAll(By.css('.kbq-select__trigger'));

            triggers[0].nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            options = overlayContainerElement.querySelectorAll('kbq-option');
        });

        it('should set the option id properly', async () => {
            const firstOptionID = options[0].id;

            expect(options[0].id).toContain('kbq-option');

            expect(options[0].id).not.toEqual(options[1].id);

            document.body.click();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            triggers[1].nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            options = overlayContainerElement.querySelectorAll('kbq-option');
            expect(options[0].id).toContain('kbq-option');

            expect(options[0].id).not.toEqual(firstOptionID);

            expect(options[0].id).not.toEqual(options[1].id);
        });
    });

    describe('with a sibling component that throws an error', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([
                SelectWithErrorSibling,
                ThrowsErrorOnInit
            ]);
        });

        it('should not crash the browser when a sibling throws an error on init', async () => {
            // Note that this test can be considered successful if the error being thrown didn't
            // end up crashing the testing setup altogether.
            expect(() => {
                TestBed.createComponent(SelectWithErrorSibling).detectChanges();
            }).toThrow(new RegExp('Oh no!', 'g'));
            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('with theming', () => {
        let fixture: ComponentFixture<BasicSelectWithTheming>;

        beforeEach(async () => {
            configureKbqSelectTestingModule([BasicSelectWithTheming]);

            fixture = TestBed.createComponent(BasicSelectWithTheming);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        it('should transfer the theme to the select panel', async () => {
            fixture.componentInstance.theme = KbqComponentColors.Error;
            fixture.componentInstance.select().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const panel = overlayContainerElement.querySelector('.kbq-select__panel') as HTMLElement;

            expect(panel.classList).toContain('kbq-error');
        });
    });

    describe('when invalid inside a form', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([InvalidSelectInForm]);
        });

        it('should not throw SelectionModel errors in addition to ngModel errors', async () => {
            const fixture = TestBed.createComponent(InvalidSelectInForm);

            // The first change detection run will throw the "ngModel is missing a name" error.
            expect(() => fixture.detectChanges()).toThrow(/the name attribute must be set/g);

            // The second run shouldn't throw selection-model related errors.
            expect(() => fixture.detectChanges()).not.toThrow();
            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('with ngModel using compareWith', () => {
        let fixture: ComponentFixture<NgModelCompareWithSelect>;
        let instance: NgModelCompareWithSelect;

        beforeEach(async () => {
            configureKbqSelectTestingModule([NgModelCompareWithSelect]);

            fixture = TestBed.createComponent(NgModelCompareWithSelect);
            instance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        describe('comparing by value', () => {
            it('should have a selection', async () => {
                const selectedOption = instance.select().selected as KbqOption;

                expect(selectedOption.value.value).toEqual('pizza-1');
            });

            it('should update when making a new selection', async () => {
                instance.options().at(-1)!.selectViaInteraction();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const selectedOption = instance.select().selected as KbqOption;

                expect(instance.selectedFood.value).toEqual('tacos-2');
                expect(selectedOption.value.value).toEqual('tacos-2');
            });
        });

        describe('comparing by reference', () => {
            let compareByReferenceSpyFn: MockInstance;

            beforeEach(async () => {
                compareByReferenceSpyFn = vi.spyOn(instance, 'compareByReference');

                instance.useCompareByReference();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            });

            it('should use the comparator', async () => {
                expect(compareByReferenceSpyFn).toHaveBeenCalled();
            });

            it('should initialize with no selection despite having a value', async () => {
                expect(instance.selectedFood.value).toBe('pizza-1');
                expect(instance.select().selected).toBeUndefined();
            });

            it('should not update the selection if value is copied on change', async () => {
                instance.options().at(0)!.selectViaInteraction();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(instance.selectedFood.value).toEqual('steak-0');
                expect(instance.select().selected).toBeUndefined();
            });

            it('should throw an error when using a non-function comparator', async () => {
                instance.useNullComparator();

                expect(() => {
                    fixture.detectChanges();
                }).toThrow(wrappedErrorMessage(getKbqSelectNonFunctionValueError()));
            });
        });
    });

    describe(`when the select's value is accessed on initialization`, () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([SelectEarlyAccessSibling]);
        });

        it('should not throw when trying to access the selected value on init', async () => {
            expect(() => {
                TestBed.createComponent(SelectEarlyAccessSibling).detectChanges();
            }).not.toThrow();
            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('inside of a form group', () => {
        let fixture: ComponentFixture<SelectInsideFormGroup>;
        let testComponent: SelectInsideFormGroup;
        let select: HTMLElement;

        beforeEach(async () => {
            configureKbqSelectTestingModule([SelectInsideFormGroup]);

            fixture = TestBed.createComponent(SelectInsideFormGroup);
            fixture.detectChanges();
            testComponent = fixture.componentInstance;
            select = fixture.debugElement.query(By.css('kbq-select')).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        // The form control is intrinsically invalid (Validators.required + empty value),
        // but until the user touches the field or submits the form the default
        // ErrorStateMatcher keeps the `.kbq-invalid` class off the host.
        it('should not set the invalid class on a clean (untouched) select', async () => {
            expect(testComponent.formGroup.untouched).toBe(true);
            expect(testComponent.formControl.invalid).toBe(true);

            expect(select.classList).not.toContain('kbq-invalid');
        });

        it('should set the invalid class after the control is touched while still invalid', async () => {
            expect(select.classList).not.toContain('kbq-invalid');

            testComponent.formControl.markAsTouched();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(select.classList).toContain('kbq-invalid');
        });

        it('should drop the invalid class once a touched-then-invalid select becomes valid', async () => {
            testComponent.formControl.markAsTouched();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(select.classList).toContain('kbq-invalid');

            testComponent.formControl.setValue('pizza-1');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(select.classList).not.toContain('kbq-invalid');
        });

        it('should colour the arrow when the error state changes outside the select', async () => {
            const arrow = select.querySelector('.kbq-select__arrow')!;
            const colorForState = vi.spyOn(testComponent.select(), 'colorForState', 'get');

            // Skips the exhaustive check, which reads every binding: a pass that still does not render the trigger
            // leaves nothing but the error state to repaint the arrow.
            fixture.detectChanges(false);

            expect(colorForState).not.toHaveBeenCalled();
            expect(arrow.classList).toContain(`kbq-${KbqComponentColors.ContrastFade}`);

            testComponent.formControl.markAsTouched();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(arrow.classList).toContain(`kbq-${KbqComponentColors.Error}`);

            testComponent.formControl.markAsUntouched();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(arrow.classList).toContain(`kbq-${KbqComponentColors.ContrastFade}`);
        });

        it('should report the error colour right after the error state is updated', () => {
            testComponent.formControl.markAsTouched();
            testComponent.select().updateErrorState();

            expect(testComponent.select().colorForState).toBe(KbqComponentColors.Error);
        });

        it('should appear as invalid when the parent form group is submitted', async () => {
            expect(select.classList).not.toContain('kbq-invalid');

            dispatchFakeEvent(fixture.debugElement.query(By.css('form')).nativeElement, 'submit');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(select.classList).toContain('kbq-invalid');
        });

        it('should set proper form group validation state on ngSubmit handler, without setTimeout', async () => {
            const submitReactiveSpyFn = vi.spyOn(fixture.componentInstance, 'submitReactive');

            dispatchFakeEvent(fixture.debugElement.query(By.css('form')).nativeElement, 'submit');

            expect(submitReactiveSpyFn).toHaveBeenCalled();
            expect(fixture.componentInstance.submitResult).toEqual('invalid');
        });

        it('should render the error messages when the parent form is submitted', async () => {
            const debugEl = fixture.debugElement.nativeElement;

            expect(debugEl.querySelectorAll('kbq-error').length).toBe(0);

            dispatchFakeEvent(fixture.debugElement.query(By.css('form')).nativeElement, 'submit');
            fixture.detectChanges();

            expect(debugEl.querySelectorAll('kbq-error').length).toBe(1);
        });

        it('should override error matching behavior via injection token', async () => {
            const errorStateMatcher: ErrorStateMatcher = {
                isErrorState: vi.fn(() => true)
            };

            fixture.destroy();

            TestBed.resetTestingModule().configureTestingModule({
                imports: [KbqSelectModule, ReactiveFormsModule, FormsModule],
                providers: [kbqErrorStateMatcherProvider(errorStateMatcher)]
            });

            const errorFixture = TestBed.createComponent(SelectInsideFormGroup);
            const component = errorFixture.componentInstance;

            errorFixture.detectChanges();

            expect(component.select().errorState()).toBe(true);
            expect(errorStateMatcher.isErrorState).toHaveBeenCalled();
            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('with custom error behavior', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([CustomErrorBehaviorSelect]);
        });

        it('should be able to override the error matching behavior via an @Input', async () => {
            const fixture = TestBed.createComponent(CustomErrorBehaviorSelect);
            const component = fixture.componentInstance;
            const matcher = vi.fn(() => true);

            fixture.detectChanges();

            expect(component.control.invalid).toBe(false);
            expect(component.select().errorState()).toBe(false);

            fixture.componentInstance.errorStateMatcher = { isErrorState: matcher };
            fixture.detectChanges();

            expect(component.select().errorState()).toBe(true);
            expect(matcher).toHaveBeenCalled();
            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('with preselected array values', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([SingleSelectWithPreselectedArrayValues]);
        });

        it('should be able to preselect an array value in single-selection mode', async () => {
            const fixture = TestBed.createComponent(SingleSelectWithPreselectedArrayValues);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixture.detectChanges();
            expect(trigger.textContent).toContain('Pizza');
            expect(fixture.componentInstance.options()[1].selected).toBe(true);
        });
    });

    describe('with custom value accessor', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([
                CompWithCustomSelect,
                CustomSelectAccessor
            ]);
        });

        it('should support use inside a custom value accessor', async () => {
            const fixture = TestBed.createComponent(CompWithCustomSelect);
            const writeValueSpyFn = vi.spyOn(fixture.componentInstance.customAccessor(), 'writeValue');

            fixture.detectChanges();

            expect(fixture.componentInstance.customAccessor().select().ngControl).toBeFalsy();

            expect(writeValueSpyFn).toHaveBeenCalled();
            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('with a falsy value', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([FalsyValueSelect]);
        });

        it('should be able to programmatically select a falsy option', async () => {
            const fixture = TestBed.createComponent(FalsyValueSelect);

            fixture.detectChanges();
            fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
            fixture.componentInstance.control.setValue(0);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.options().at(0)!.selected).toBe(true);

            expect(overlayContainerElement.querySelectorAll('kbq-option')[0].classList).toContain('kbq-selected');
        });
    });

    describe('with OnPush', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([
                BasicSelectOnPush,
                BasicSelectOnPushPreselected
            ]);
        });

        it('should set the trigger text based on the value when initialized', async () => {
            const fixture = TestBed.createComponent(BasicSelectOnPushPreselected);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixture.detectChanges();

            expect(trigger.textContent).toContain('Pizza');
        });

        it('should update the trigger based on the value', async () => {
            const fixture = TestBed.createComponent(BasicSelectOnPush);

            fixture.detectChanges();
            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixture.componentInstance.control.setValue('pizza-1');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(trigger.textContent).toContain('Pizza');

            fixture.componentInstance.control.reset();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(trigger.textContent).not.toContain('Pizza');
        });
    });

    describe('with custom trigger', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([SelectWithCustomTrigger]);
        });

        it('should allow the user to customize the label', async () => {
            const fixture = TestBed.createComponent(SelectWithCustomTrigger);

            fixture.detectChanges();

            fixture.componentInstance.control.setValue('pizza-1');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const label = fixture.debugElement.query(By.css('.kbq-select__matcher')).nativeElement;

            expect(label.textContent).toContain('azziP');
        });
    });

    describe('when reseting the value by setting null or undefined', () => {
        let fixture: ComponentFixture<ResetValuesSelect>;
        let trigger: HTMLElement;
        let formField: HTMLElement;
        let options: NodeListOf<HTMLElement>;

        beforeEach(async () => {
            configureKbqSelectTestingModule([ResetValuesSelect]);

            fixture = TestBed.createComponent(ResetValuesSelect);
            fixture.detectChanges();
            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            formField = fixture.debugElement.query(By.css('.kbq-form-field')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            options = overlayContainerElement.querySelectorAll('kbq-option');
            options[0].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();
        });

        it('should reset when an option with an undefined value is selected', async () => {
            options[4].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.control.value).toBeUndefined();
            expect(fixture.componentInstance.select().selected).toBeFalsy();
            expect(formField.classList).not.toContain('kbq-form-field-should-float');
            expect(trigger.textContent).not.toContain('Undefined');
        });

        it('should reset when an option with a null value is selected', async () => {
            options[5].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.control.value).toBeNull();
            expect(fixture.componentInstance.select().selected).toBeFalsy();
            expect(formField.classList).not.toContain('kbq-form-field-should-float');
            expect(trigger.textContent).not.toContain('Null');
        });

        it('should reset when a blank option is selected', async () => {
            options[6].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.control.value).toBeUndefined();
            expect(fixture.componentInstance.select().selected).toBeFalsy();
            expect(formField.classList).not.toContain('kbq-form-field-should-float');
            expect(trigger.textContent).not.toContain('None');
        });

        it('should not mark the reset option as selected', async () => {
            options[5].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            fixture.componentInstance.select().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(options[5].classList).not.toContain('kbq-selected');
        });

        it('should not reset when any other falsy option is selected', async () => {
            options[3].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.control.value).toBe(false);
            expect(fixture.componentInstance.select().selected).toBeTruthy();
            expect(trigger.textContent).toContain('Falsy');
        });

        it('should not consider the reset values as selected when resetting the form control', async () => {
            fixture.componentInstance.control.reset();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.control.value).toBeNull();
            expect(fixture.componentInstance.select().selected).toBeFalsy();
            expect(trigger.textContent).not.toContain('Null');
            expect(trigger.textContent).not.toContain('Undefined');
        });
    });

    describe('without Angular forms', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([
                BasicSelectWithoutForms,
                BasicSelectWithoutFormsPreselected,
                BasicSelectWithoutFormsMultiple
            ]);
        });

        it('should set the value when options are clicked', async () => {
            const fixture = TestBed.createComponent(BasicSelectWithoutForms);

            fixture.detectChanges();
            expect(fixture.componentInstance.selectedFood).toBeFalsy();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelector('kbq-option') as HTMLElement).click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selectedFood).toBe('steak-0');
            expect(fixture.componentInstance.select().value()).toBe('steak-0');
            expect(trigger.textContent).toContain('Steak');

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelectorAll('kbq-option')[2] as HTMLElement).click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selectedFood).toBe('sandwich-2');
            expect(fixture.componentInstance.select().value()).toBe('sandwich-2');
            expect(trigger.textContent).toContain('Sandwich');
        });

        it('should mark options as selected when the value is set', async () => {
            const fixture = TestBed.createComponent(BasicSelectWithoutForms);

            fixture.detectChanges();
            fixture.componentInstance.selectedFood = 'sandwich-2';
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            expect(trigger.textContent).toContain('Sandwich');

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const option = overlayContainerElement.querySelectorAll('kbq-option')[2];

            expect(option.classList).toContain('kbq-selected');
            expect(fixture.componentInstance.select().value()).toBe('sandwich-2');
        });

        it('should select the options of a value set in code', async () => {
            const fixture = TestBed.createComponent(BasicSelectWithoutForms);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select();

            select.value.set('sandwich-2');
            fixture.detectChanges();

            expect(select.value()).toBe('sandwich-2');
            expect(fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.textContent).toContain(
                'Sandwich'
            );

            select.value.set(null);
            fixture.detectChanges();

            expect(select.empty()).toBe(true);
        });

        it('should reset the label when a null value is set', async () => {
            const fixture = TestBed.createComponent(BasicSelectWithoutForms);

            fixture.detectChanges();
            expect(fixture.componentInstance.selectedFood).toBeFalsy();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelector('kbq-option') as HTMLElement).click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selectedFood).toBe('steak-0');
            expect(fixture.componentInstance.select().value()).toBe('steak-0');
            expect(trigger.textContent).toContain('Steak');

            fixture.componentInstance.selectedFood = null;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.select().value()).toBeNull();
            expect(trigger.textContent).not.toContain('Steak');
        });

        it('should reflect the preselected value', async () => {
            const fixture = TestBed.createComponent(BasicSelectWithoutFormsPreselected);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixture.detectChanges();
            expect(trigger.textContent).toContain('Pizza');

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const option = overlayContainerElement.querySelectorAll('kbq-option')[1];

            expect(option.classList).toContain('kbq-selected');
            expect(fixture.componentInstance.select().value()).toBe('pizza-1');
        });

        it('should be able to select multiple values', async () => {
            const fixture = TestBed.createComponent(BasicSelectWithoutFormsMultiple);

            fixture.detectChanges();
            expect(fixture.componentInstance.selectedFoods).toBeFalsy();

            const trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selectedFoods).toEqual(['steak-0']);
            expect(fixture.componentInstance.select().value()).toEqual(['steak-0']);
            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (t: Element) => t.textContent!.trim())).toEqual([
                'Steak'
            ]);

            options[2].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.selectedFoods).toEqual(['steak-0', 'sandwich-2']);
            expect(fixture.componentInstance.select().value()).toEqual(['steak-0', 'sandwich-2']);
            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (t: Element) => t.textContent!.trim())).toEqual([
                'Steak',
                'Sandwich'
            ]);

            options[1].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            // Panel order, not click order: the value is sorted by the position of the option in the panel.
            expect(fixture.componentInstance.selectedFoods).toEqual(['steak-0', 'pizza-1', 'sandwich-2']);
            expect(fixture.componentInstance.select().value()).toEqual(['steak-0', 'pizza-1', 'sandwich-2']);
            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (t: Element) => t.textContent!.trim())).toEqual([
                'Steak',
                'Pizza',
                'Sandwich'
            ]);
        });

        it('should restore focus to the host element', async () => {
            const fixture = TestBed.createComponent(BasicSelectWithoutForms);

            fixture.detectChanges();
            fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelector('kbq-option') as HTMLElement).click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.debugElement.nativeElement.querySelector('kbq-select');

            expect(document.activeElement).toBe(select);
        });

        it('should not restore focus to the host element when clicking outside', async () => {
            const fixture = TestBed.createComponent(BasicSelectWithoutForms);
            const select = fixture.debugElement.nativeElement.querySelector('kbq-select');

            fixture.detectChanges();
            fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            select.blur(); // Blur manually since the programmatic click might not do it.
            dispatchFakeEvent(document.body, 'click');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).not.toBe(select);
        });

        it('should update the data binding before emitting the change event', async () => {
            const fixture = TestBed.createComponent(BasicSelectWithoutForms);
            const instance = fixture.componentInstance;
            const spy = vi.fn();

            fixture.detectChanges();
            instance.select().selectionChange.subscribe(() => spy(instance.selectedFood));

            expect(instance.selectedFood).toBeFalsy();

            fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelector('kbq-option') as HTMLElement).click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(instance.selectedFood).toBe('steak-0');
            expect(spy).toHaveBeenCalledWith('steak-0');
        });
    });

    describe('with option centering disabled', () => {
        let fixture: ComponentFixture<SelectWithoutOptionCentering>;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqSelectTestingModule([
                SelectWithoutOptionCentering
            ]);

            fixture = TestBed.createComponent(SelectWithoutOptionCentering);
            fixture.detectChanges();
            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        it('should not align the active option with the trigger if centering is disabled', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const scrollContainer = document.querySelector('.cdk-overlay-pane .kbq-select__panel')!;

            // The panel should be scrolled to 0 because centering the option disabled.
            expect(scrollContainer.scrollTop).toEqual(0);
            // The trigger should contain 'Pizza' because it was preselected
            expect(trigger.textContent).toContain('Pizza');
            // The selected index should be 1 because it was preselected
            expect(fixture.componentInstance.options()[1].selected).toBe(true);
            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('with multiple selection', () => {
        let fixture: ComponentFixture<MultiSelect>;
        let testInstance: MultiSelect;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqSelectTestingModule([
                MultiSelect,
                MultiSelectWithCustomizedTagContent,
                MultiSelectNarrow,
                MultiSelectWithNonSelectableOption
            ]);
            fixture = TestBed.createComponent(MultiSelect);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        it('should be able to select multiple values', async () => {
            trigger.click();
            fixture.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].click();
            options[2].click();
            options[5].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual(['steak-0', 'tacos-2', 'eggs-5']);
        });

        it('should be able to toggle an option on and off', async () => {
            trigger.click();
            fixture.detectChanges();

            const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;

            option.click();
            fixture.detectChanges();

            expect(testInstance.control.value).toEqual(['steak-0']);

            option.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual([]);
        });

        it('should update the label', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].click();
            options[2].click();
            options[5].click();
            fixture.detectChanges();

            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (item) => item.textContent!.trim())).toEqual([
                'Steak',
                'Tacos',
                'Eggs'
            ]);

            options[2].click();
            await vi.advanceTimersByTimeAsync(100);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (item) => item.textContent!.trim())).toEqual([
                'Steak',
                'Eggs'
            ]);
        });

        it('should be able to set the selected value by taking an array', async () => {
            trigger.click();
            testInstance.control.setValue(['steak-0', 'eggs-5']);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const optionNodes = overlayContainerElement.querySelectorAll('kbq-option');

            const optionInstances = testInstance.options();

            expect(optionNodes[0].classList).toContain('kbq-selected');
            expect(optionNodes[5].classList).toContain('kbq-selected');

            expect(optionInstances[0].selected).toBe(true);
            expect(optionInstances[5].selected).toBe(true);
        });

        it('should override the previously-selected value when setting an array', async () => {
            trigger.click();
            fixture.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].click();
            fixture.detectChanges();

            expect(options[0].classList).toContain('kbq-selected');

            testInstance.control.setValue(['eggs-5']);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(options[0].classList).not.toContain('kbq-selected');
            expect(options[5].classList).toContain('kbq-selected');
        });

        it('should not close the panel when clicking on options', async () => {
            trigger.click();
            fixture.detectChanges();

            expect(testInstance.select().panelOpen).toBe(true);

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].click();
            options[1].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.select().panelOpen).toBe(true);
        });

        it('should sort the selected options based on their order in the panel', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[2].click();
            options[0].click();
            options[1].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            // Panel order (Steak, Pizza, Tacos), not the order the three were clicked in.
            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (t) => t.textContent!.trim())).toEqual([
                'Steak',
                'Pizza',
                'Tacos'
            ]);
            expect(fixture.componentInstance.control.value).toEqual(['steak-0', 'pizza-1', 'tacos-2']);
        });

        it('should sort the selected options in reverse in rtl', async () => {
            dir.value = 'rtl';
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[2].click();
            options[0].click();
            options[1].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (t) => t.textContent!.trim())).toEqual([
                'Tacos',
                'Pizza',
                'Steak'
            ]);
            expect(fixture.componentInstance.control.value).toEqual(['steak-0', 'pizza-1', 'tacos-2']);
        });

        // Regression: the trigger reverses a copy of the selection in rtl. Reversing
        // `SelectionModel.selected` itself would reorder the selection, because CDK memoises that array
        // and hands out the very same instance on every read.
        it('should not reorder the selection model when the trigger is reversed in rtl', async () => {
            dir.value = 'rtl';
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[2].click();
            options[0].click();
            options[1].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            fixture.detectChanges();
            fixture.detectChanges();

            expect(testInstance.select().selectionModel!.selected.map((option) => option.value)).toEqual([
                'steak-0',
                'pizza-1',
                'tacos-2'
            ]);
        });

        it('should be able to customize the value sorting logic', async () => {
            fixture.componentInstance.sortComparator = (a, b, optionsArray) => {
                return optionsArray.indexOf(b) - optionsArray.indexOf(a);
            };

            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            for (let i = 0; i < 3; i++) {
                options[i].click();
            }

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            // Expect the items to be in reverse order.
            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (t) => t.textContent!.trim())).toEqual([
                'Tacos',
                'Pizza',
                'Steak'
            ]);
            expect(fixture.componentInstance.control.value).toEqual(['tacos-2', 'pizza-1', 'steak-0']);
        });

        it('should sort the values that get set via the model based on the panel order', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            testInstance.control.setValue(['tacos-2', 'steak-0', 'pizza-1']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (t) => t.textContent!.trim())).toEqual([
                'Steak',
                'Pizza',
                'Tacos'
            ]);
        });

        it('should reverse sort the values, that get set via the model in rtl', async () => {
            dir.value = 'rtl';
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            testInstance.control.setValue(['tacos-2', 'steak-0', 'pizza-1']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (t) => t.textContent!.trim())).toEqual([
                'Tacos',
                'Pizza',
                'Steak'
            ]);
        });

        it('should throw an exception when trying to set a non-array value', async () => {
            expect(() => {
                testInstance.control.setValue('not-an-array');
            }).toThrow(wrappedErrorMessage(getKbqSelectNonArrayValueError()));
        });

        it('should throw an exception when trying to change multiple mode after init', async () => {
            testInstance.multiple = false;

            expect(() => fixture.detectChanges()).toThrow(wrappedErrorMessage(getKbqSelectDynamicMultipleError()));
        });

        it('should pass the `multiple` value to all of the option instances', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.options().every((option: any) => option.multiple)).toBe(true);

            testInstance.foods.push({ value: 'cake-8', viewValue: 'Cake' });
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);

            expect(testInstance.options().every((option) => !!option.multiple)).toBe(true);
        });

        it('should update the active item index on click', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(0);

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[2].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(2);
        });

        it('should be to select an option with a `null` value', async () => {
            fixture.componentInstance.foods = [
                { value: null, viewValue: 'Steak' },
                { value: 'pizza-1', viewValue: 'Pizza' },
                { value: null, viewValue: 'Tacos' }
            ];

            fixture.detectChanges();
            trigger.click();
            fixture.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].click();
            options[1].click();
            options[2].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual([null, 'pizza-1', null]);
        });

        it('should select options when pressing shift + click', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(0);

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value.length).toBe(1);

            options[5].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value.length).toBe(6);
        });

        it('should deselect a range with shift + click when the active option is not selected', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.componentInstance.select().keyManager.activeItemIndex).toBe(0);

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            // Select options[0] and options[1].
            options[0].click();
            options[1].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual(['steak-0', 'pizza-1']);

            // Toggle options[0] off so that the active (last-clicked) option is NOT selected.
            options[0].click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual(['pizza-1']);

            // Shift+click: because the active option is unselected, the range 0..5 is forced to
            // the unselected state, deselecting options[1] which was the only previously selected.
            options[5].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual([]);
        });

        it('should not deselect a disabled option on a repeated shift + click', async () => {
            testInstance.control.setValue(['tacos-2']);
            fixture.detectChanges();

            testInstance.foods[2].disabled = true;
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
            const shiftClickDisabledOption = async () => {
                options[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();
            };

            // Twice on purpose: the first shift-click re-anchors the range onto the disabled option, and
            // the second one then took the `toIndex === fromIndex` branch, toggling it straight through
            // the selection model. That path emits no `selectionChange`, so nothing could repair it.
            await shiftClickDisabledOption();
            await shiftClickDisabledOption();

            expect(testInstance.options()[2].selected).toBe(true);
            expect(testInstance.select().selectionModel!.isSelected(testInstance.options()[2])).toBe(true);
            expect(testInstance.control.value).toEqual(['tacos-2']);
            // A rejected click must leave the range anchor alone: parking it on an option the user cannot
            // toggle would let that option's frozen selected state dictate the next shift-range.
            expect(testInstance.select().keyManager.activeItemIndex).toBe(0);
        });

        it('should not select a non-selectable option on shift + click', async () => {
            fixture.destroy();

            const nonSelectableFixture = TestBed.createComponent(MultiSelectWithNonSelectableOption);

            nonSelectableFixture.detectChanges();
            nonSelectableFixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement.click();
            nonSelectableFixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
            const select = nonSelectableFixture.componentInstance.select();

            // A single click is the whole reproduction here: the non-selectable option is the first item,
            // so it is already the active one when the panel opens and the shift-click lands straight in
            // the `toIndex === fromIndex` branch. Clicking twice would toggle it back out and hide the bug.
            options[0].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
            nonSelectableFixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(select.selectionModel!.selected.length).toBe(0);
            expect(options[0].classList).not.toContain('kbq-selected');
            expect(nonSelectableFixture.componentInstance.control.value).toBeFalsy();
        });

        it('should select all options when pressing ctrl + a', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-select');
            const options = fixture.componentInstance.options();

            expect(testInstance.control.value).toBeFalsy();
            expect(options.every((option) => option.selected)).toBe(false);

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(options.every((option) => option.selected)).toBe(true);
            expect(testInstance.control.value).toEqual([
                'steak-0',
                'pizza-1',
                'tacos-2',
                'sandwich-3',
                'chips-4',
                'eggs-5',
                'pasta-6',
                'sushi-7'
            ]);
        });

        it('should select all options when pressing cmd + a on macOS (metaKey)', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-select');
            const options = fixture.componentInstance.options();

            expect(options.every((option) => option.selected)).toBe(false);

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'metaKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(options.every((option) => option.selected)).toBe(true);
        });

        it('should skip disabled options when using ctrl + a', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-select');

            for (let i = 0; i < 3; i++) {
                fixture.componentInstance.foods[i].disabled = true;
            }

            fixture.detectChanges();

            expect(testInstance.control.value).toBeFalsy();

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(testInstance.control.value).toEqual([
                'sandwich-3',
                'chips-4',
                'eggs-5',
                'pasta-6',
                'sushi-7'
            ]);
        });

        it('should select all options when pressing ctrl + a when some options are selected', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-select');
            const options = fixture.componentInstance.options();

            options[0].select();
            fixture.detectChanges();

            expect(testInstance.control.value).toEqual(['steak-0']);
            expect(options.some((option) => option.selected)).toBe(true);

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(options.every((option) => option.selected)).toBe(true);
            expect(testInstance.control.value).toEqual([
                'steak-0',
                'pizza-1',
                'tacos-2',
                'sandwich-3',
                'chips-4',
                'eggs-5',
                'pasta-6',
                'sushi-7'
            ]);
        });

        it('should deselect all options with ctrl + a if all options are selected and selectAllToggle is enabled', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-select');
            const options = fixture.componentInstance.options();

            fixture.componentInstance.selectAllToggle = true;
            fixture.detectChanges();

            options.forEach((option) => option.select());
            fixture.detectChanges();

            expect(testInstance.control.value).toEqual([
                'steak-0',
                'pizza-1',
                'tacos-2',
                'sandwich-3',
                'chips-4',
                'eggs-5',
                'pasta-6',
                'sushi-7'
            ]);
            expect(options.every((option) => option.selected)).toBe(true);

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(options.some((option) => option.selected)).toBe(false);
            expect(testInstance.control.value).toEqual([]);
        });

        it('should keep all options selected with ctrl + a by default (selectAllToggle off)', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-select');
            const options = fixture.componentInstance.options();

            options.forEach((option) => option.select());
            fixture.detectChanges();

            expect(options.every((option) => option.selected)).toBe(true);

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(options.every((option) => option.selected)).toBe(true);
        });

        it('should emit onSelectAll with selected=true on a no-op ctrl + a when everything is already selected', () => {
            const selectElement = fixture.nativeElement.querySelector('kbq-select');
            const options = fixture.componentInstance.options();
            const onSelectAll = vi.fn();

            fixture.componentInstance.select().onSelectAll.subscribe(onSelectAll);

            options.forEach((option) => option.select());
            fixture.detectChanges();

            fixture.componentInstance.select().open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(onSelectAll).toHaveBeenCalledTimes(1);
            // reflects the post-shortcut state (everything is still selected), not a stale false
            expect(onSelectAll.mock.calls[0][0].selected).toBe(true);
            expect(options.every((option) => option.selected)).toBe(true);
        });

        it('should allow providing custom tag content', async () => {
            const fixtureCustomizedContent = TestBed.createComponent(MultiSelectWithCustomizedTagContent);
            const componentInstance = fixtureCustomizedContent.componentInstance;

            fixtureCustomizedContent.detectChanges();

            trigger = fixtureCustomizedContent.debugElement.query(
                By.css('.kbq-select__trigger_multiple')
            ).nativeElement;
            fixtureCustomizedContent.detectChanges();

            trigger.click();
            fixtureCustomizedContent.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(
                componentInstance
                    .kbqSelect()
                    .tags.map((tag) => tag.nativeElement?.textContent)
                    .every((tagTextContent) => tagTextContent!.includes(componentInstance.customizedTextToken))
            ).toEqual(true);
        });

        it('should hide tags if tags container is overflown', async () => {
            const fixtureTest = TestBed.createComponent(MultiSelectNarrow);
            const componentInstance: MultiSelectNarrow = fixtureTest.componentInstance;
            const triggerEl: HTMLElement = fixtureTest.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixtureTest.detectChanges();

            triggerEl.click();
            fixtureTest.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            for (let step = 0; step < 6; step++) {
                if (options.item(step)) {
                    options.item(step).click();
                }
            }

            fixtureTest.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(componentInstance.select().hiddenItems()).not.toBeFalsy();
        });

        it('should compute hidden items correctly', async () => {
            const restoreLayout = stubTagLayout();

            try {
                const fixtureTest = TestBed.createComponent(MultiSelectNarrow);
                const componentInstance: MultiSelectNarrow = fixtureTest.componentInstance;
                const triggerEl = fixtureTest.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

                fixtureTest.detectChanges();

                triggerEl.click();
                fixtureTest.detectChanges();

                const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                for (let step = 0; step < 2; step++) {
                    options.item(step)?.click();
                }

                fixtureTest.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();

                expect(componentInstance.select().hiddenItems()).toEqual(1);

                options.item(2).click();
                fixtureTest.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();

                expect(componentInstance.select().hiddenItems()).toEqual(2);

                fixtureTest.detectChanges();

                const counter: HTMLElement = triggerEl.querySelector('.kbq-select__match-hidden-text');

                expect(counter.textContent?.trim()).toBe('+2');
                expect(counter.classList).toContain('kbq-select__match-hidden-text_visible');
            } finally {
                restoreLayout();
            }
        });

        it('should not throw when the hidden-text element is not yet in the DOM', async () => {
            // Regression: in multiple mode with preset values restored programmatically,
            // `calculateHiddenItems` may run (via setTimeout) before the trigger view has
            // materialized `.kbq-select__match-hidden-text`. `querySelector` then returns null,
            // and on Angular 20 `Renderer2.setStyle(null, ...)` throws. We must tolerate the
            // missing element instead of crashing.
            const originalQuerySelector = HTMLElement.prototype.querySelector;

            const fixtureTest = TestBed.createComponent(MultiSelectNarrow);
            const componentInstance: MultiSelectNarrow = fixtureTest.componentInstance;
            const triggerEl = fixtureTest.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixtureTest.detectChanges();

            triggerEl.click();
            fixtureTest.detectChanges();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options.item(0)?.click();
            options.item(1)?.click();

            fixtureTest.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            HTMLElement.prototype.querySelector = function (this: HTMLElement, selectors: string) {
                if (selectors === '.kbq-select__match-hidden-text') return null;

                return originalQuerySelector.call(this, selectors);
            } as typeof HTMLElement.prototype.querySelector;

            try {
                expect(() => componentInstance.select().calculateHiddenItems()).not.toThrow();
            } finally {
                HTMLElement.prototype.querySelector = originalQuerySelector;
            }
        });
    });

    describe('option tooltip', () => {
        let fixture: ComponentFixture<SelectWithLongOptionText>;
        let trigger: HTMLElement;
        let originalResizeObserver: typeof ResizeObserver;

        class MockedResizeObserver implements ResizeObserver {
            elements: Element[] = [];

            constructor(private callback: ResizeObserverCallback) {
                window.addEventListener('resize', () => this.onWindowResize());
            }

            observe(target: Element): void {
                this.elements.push(target);
            }

            unobserve(target: Element): void {
                const idx = this.elements.indexOf(target);

                if (idx > -1) {
                    this.elements.splice(idx, 1);
                }
            }

            disconnect(): void {
                window.removeEventListener('resize', this.onWindowResize.bind(this));
            }

            private onWindowResize(): void {
                const entries = this.elements.map((target) => ({ target }) as ResizeObserverEntry);

                this.callback(entries, this);
            }
        }

        beforeEach(async () => {
            originalResizeObserver = window.ResizeObserver;
            (window as any).ResizeObserver = MockedResizeObserver;

            configureKbqSelectTestingModule([SelectWithLongOptionText]);

            fixture = TestBed.createComponent(SelectWithLongOptionText);
            fixture.detectChanges();

            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        afterEach(() => {
            window.ResizeObserver = originalResizeObserver;
        });

        it('should not display tooltip if ellipse not applied', async () => {
            trigger.click();
            fixture.detectChanges();
            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[0].style.width = '200px';

            dispatchMouseEvent(options[0], 'mouseenter');
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const tooltips = document.querySelectorAll('.kbq-tooltip__content');

            expect(tooltips.length).toEqual(0);
            await vi.runOnlyPendingTimersAsync();
        });

        /**
         * Forces `KbqOptionTooltip.isOverflown` to true on the given option by mocking
         * scrollWidth/clientWidth on its `.kbq-option-text` element. JSDOM does not
         * compute layout, so the values are otherwise both 0.
         */
        function mockOverflow(option: HTMLElement): void {
            const textEl = option.querySelector('.kbq-option-text') as HTMLElement;

            Object.defineProperty(textEl, 'clientWidth', { configurable: true, value: 100 });
            Object.defineProperty(textEl, 'scrollWidth', { configurable: true, value: 500 });
        }

        it('should display tooltip if ellipse applied', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            mockOverflow(options[1]);

            dispatchMouseEvent(options[1], 'mouseenter');
            fixture.detectChanges();

            // KbqTooltipTrigger uses an enterDelay of 400ms before showing.
            await vi.advanceTimersByTimeAsync(500);
            fixture.detectChanges();

            const tooltips = document.querySelectorAll('.kbq-tooltip__content');

            expect(tooltips.length).toEqual(1);
            expect(tooltips[0].textContent!.trim()).toEqual(options[1].textContent!.trim());

            dispatchMouseEvent(options[1], 'mouseleave');
            await vi.advanceTimersByTimeAsync(500);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        it('should reactively update disabled via ResizeObserver without mouseenter', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
            const directive = getDebugNode(options[1])!.injector.get(KbqOptionTooltip);

            // JSDOM defaults: clientWidth=0, scrollWidth=0 → not overflown → disabled
            expect(directive.disabled).toBe(true);

            mockOverflow(options[1]);
            window.dispatchEvent(new Event('resize'));
            await vi.advanceTimersByTimeAsync(150); // past debounceTime(100)

            expect(directive.disabled).toBe(false);

            await vi.runOnlyPendingTimersAsync();
        });

        it('should keep kbqTooltipDisabled over an option whose text is clipped', async () => {
            fixture.componentInstance.tooltipDisabled = true;
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
            const directive = getDebugNode(options[1])!.injector.get(KbqOptionTooltip);

            mockOverflow(options[1]);
            window.dispatchEvent(new Event('resize'));
            dispatchMouseEvent(options[1], 'mouseenter');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(500);
            fixture.detectChanges();

            expect(directive.disabled).toBe(true);
            expect(document.querySelectorAll('.kbq-tooltip__content').length).toBe(0);
        });

        /** Forces one line of a two-line option to clip, without overflowing `.kbq-option-text` itself. */
        function mockLineOverflow(option: HTMLElement, textOverflow = 'ellipsis'): void {
            const line = option.querySelector('.name-line') as HTMLElement;

            line.style.textOverflow = textOverflow;
            Object.defineProperty(line, 'clientWidth', { configurable: true, value: 100 });
            Object.defineProperty(line, 'scrollWidth', { configurable: true, value: 500 });
        }

        it('should display tooltip when a two-line option clips one of its lines', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
            const twoLine = options[options.length - 1];

            mockLineOverflow(twoLine);
            dispatchMouseEvent(twoLine, 'mouseenter');
            fixture.detectChanges();

            // KbqTooltipTrigger uses an enterDelay of 400ms before showing.
            await vi.advanceTimersByTimeAsync(500);
            fixture.detectChanges();

            const tooltips = document.querySelectorAll('.kbq-tooltip__content');

            expect(tooltips.length).toEqual(1);
            // The caption stays out of the hint: `viewValue` skips it rather than reading raw textContent.
            expect(tooltips[0].textContent!.trim()).toEqual('Two line option');

            dispatchMouseEvent(twoLine, 'mouseleave');
            await vi.advanceTimersByTimeAsync(500);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        it('should ignore a clipped line that is not truncated with an ellipsis', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
            const twoLine = options[options.length - 1];
            const directive = getDebugNode(twoLine)!.injector.get(KbqOptionTooltip);

            // A child clipping for a non-text reason must not be read as truncated text.
            mockLineOverflow(twoLine, 'clip');
            dispatchMouseEvent(twoLine, 'mouseenter');
            fixture.detectChanges();

            expect(directive.disabled).toBe(true);

            await vi.runOnlyPendingTimersAsync();
        });

        it('should open beside the option: right first, left as the only fallback', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
            const directive = getDebugNode(options[1])!.injector.get(KbqOptionTooltip);

            expect(directive.tooltipPlacement).toBe('right');
            expect(directive['getPrioritizedPositions']()).toEqual([
                { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center' },
                { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center' }
            ]);

            await vi.runOnlyPendingTimersAsync();
        });

        it('should keep an explicit kbqPlacementPriority on the option', async () => {
            fixture.componentInstance.placementPriority = ['bottom'];
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
            const directive = getDebugNode(options[1])!.injector.get(KbqOptionTooltip);

            expect(directive['placementPriority']).toEqual(['bottom']);
            expect(directive['getPrioritizedPositions']()).toEqual([
                { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top' }
            ]);

            await vi.runOnlyPendingTimersAsync();
        });

        it('should keep an explicit kbqPlacement on the option', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');
            const directive = getDebugNode(options[2])!.injector.get(KbqOptionTooltip);

            // Even `top` — the value of an unset placement — is honoured when bound explicitly.
            expect(directive['placementPriority']).toBeNull();
            expect(directive.tooltipPlacement).toBe('top');
            expect(directive['getPrioritizedPositions']()[0]).toEqual({
                originX: 'center',
                originY: 'top',
                overlayX: 'center',
                overlayY: 'bottom'
            });

            await vi.runOnlyPendingTimersAsync();
        });

        // Reactive tooltip content updates after option mutation are covered by
        // e2e.playwright-spec.ts (MutationObserver/ContentObserver flow needs a real browser).
    });

    describe('with cdk-virtual-scroll-viewport', () => {
        beforeEach(() => {
            TestBed.configureTestingModule({
                imports: [
                    KbqFormFieldModule,
                    KbqSelectModule,
                    KbqInputModule,
                    KbqTagsModule,
                    ReactiveFormsModule,
                    FormsModule,
                    ScrollingModule,
                    CdkVirtualScrollViewportSelect,
                    CdkVirtualScrollViewportSelectOptionAsObject
                ]
            }).compileComponents();

            inject([OverlayContainer], (oc: OverlayContainer) => {
                overlayContainer = oc;
                overlayContainerElement = oc.getContainerElement();
            })();
        });

        let fixture: ComponentFixture<CdkVirtualScrollViewportSelect>;
        let testInstance: CdkVirtualScrollViewportSelect;

        beforeEach(async () => {
            fixture = TestBed.createComponent(CdkVirtualScrollViewportSelect<string>);
            testInstance = fixture.componentInstance;
            await finishInit(fixture);
        });

        afterEach(() => vi.runOnlyPendingTimersAsync());

        it('should sort selected tags when some options hidden', async () => {
            testInstance.select().open();
            await finishInit(fixture);

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            fixture.autoDetectChanges();
            await vi.runOnlyPendingTimersAsync();

            for (const index of [5, 3, 7]) {
                if (options[index]) {
                    options[index].click();
                    fixture.autoDetectChanges();
                    await vi.runOnlyPendingTimersAsync();
                }
            }

            fixture.autoDetectChanges();
            await vi.runOnlyPendingTimersAsync();

            const selectedOptions: string[] = testInstance
                .select()
                .selectionModel!.selected.map((option) => option.value);

            testInstance
                .select()
                .options.changes.pipe(take(1))
                .subscribe(() => {
                    const currentSelectedOptions: string[] = testInstance
                        .select()
                        .selectionModel!.selected.map((option) => option.value);

                    expect(selectedOptions.length).toEqual(currentSelectedOptions.length);
                    expect(selectedOptions).toEqual(currentSelectedOptions);
                });

            // simulate option removal for detection checks
            (testInstance as any).options = (testInstance.options as any).filter(
                (option: any) => option !== selectedOptions[2]
            );
            fixture.autoDetectChanges();
            await vi.runOnlyPendingTimersAsync();
            await vi.advanceTimersByTimeAsync(1);
        });

        it('should render tags for non-rendered KbqOptions/values', async () => {
            const selectMatcher = fixture.debugElement.query(By.css('.kbq-select__matcher')).nativeElement;

            testInstance.values = [OPTIONS[0], OPTIONS[OPTIONS.length - 1]];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            testInstance.select().open();
            await finishInit(fixture);

            const tags: NodeListOf<HTMLElement> = selectMatcher.querySelectorAll('kbq-tag');

            fixture.detectChanges();

            expect(tags.length).toEqual(2);
            expect(testInstance.select().keyManager.activeItem).toBeInstanceOf(KbqOption);
            expect((testInstance.select().selected as any[]).length).toEqual(2);
            expect((testInstance.select().selected as any[])[1]).toBeInstanceOf(KbqVirtualOption);
        });

        it('should recalculate hidden items when previous rendered options range disappeared', async () => {
            const fixture = TestBed.createComponent(CdkVirtualScrollViewportSelectOptionAsObject);
            const testInstance = fixture.componentInstance;

            await finishInit(fixture);

            const triggerEl: HTMLElement = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;

            fixture.autoDetectChanges();
            await vi.runOnlyPendingTimersAsync();

            testInstance.style = { width: '100px' };
            triggerEl.click();
            fixture.detectChanges();

            let options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            for (const option of options) {
                option.click();
                await vi.advanceTimersByTimeAsync(0);
            }

            fixture.autoDetectChanges();
            await vi.runOnlyPendingTimersAsync();

            const hiddenItemBeforeRenderedOptionsChange = fixture.componentInstance.select().hiddenItems();

            testInstance.viewport().setRenderedRange({ start: options.length + 1, end: options.length * 2 + 1 });
            // finishInit(fixture);
            fixture.autoDetectChanges();
            await vi.advanceTimersByTimeAsync(1);

            options = overlayContainerElement.querySelectorAll('kbq-option');

            for (const option of options) {
                option.click();
                await vi.advanceTimersByTimeAsync(0);
            }

            expect(testInstance.select().hiddenItems()).not.toEqual(hiddenItemBeforeRenderedOptionsChange);
        });

        it('should calculate hidden items with virtual options', async () => {
            const restoreLayout = stubTagLayout();

            try {
                const triggerEl: HTMLElement = getSelectTriggerDebugElement(fixture).nativeElement;

                testInstance.style = { width: '100px' };

                triggerEl.click();
                fixture.detectChanges();

                const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                for (let step = 0; step < 2; step++) {
                    options.item(step)?.click();
                    await vi.advanceTimersByTimeAsync(0);
                }

                fixture.autoDetectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(testInstance.select().hiddenItems()).toEqual(1);

                options.item(2).click();
                fixture.autoDetectChanges();
                await vi.advanceTimersByTimeAsync(0);
                await vi.runOnlyPendingTimersAsync();
                expect(testInstance.select().hiddenItems()).toEqual(2);
            } finally {
                restoreLayout();
            }
        });

        describe('virtualOptionFactory', () => {
            it('should render trigger label via factory for object values (single mode)', async () => {
                const singleFixture = TestBed.createComponent(CdkVirtualScrollSingleSelectWithFactory);
                const instance = singleFixture.componentInstance;

                await finishInit(singleFixture);

                instance.value = instance.options[0];
                singleFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const triggerText = singleFixture.debugElement
                    .query(By.css('.kbq-select__matcher-text'))
                    .nativeElement.textContent.trim();

                expect(triggerText).toBe(instance.options[0].name);
            });

            it('should render label for pre-selected value outside viewport (single mode)', async () => {
                const singleFixture = TestBed.createComponent(CdkVirtualScrollSingleSelectWithFactory);
                const instance = singleFixture.componentInstance;

                // Pick a value far past the initial rendered window so its KbqOption is not in the QueryList.
                const target = instance.options[instance.options.length - 1];

                instance.value = target;
                await finishInit(singleFixture);

                const triggerText = singleFixture.debugElement
                    .query(By.css('.kbq-select__matcher-text'))
                    .nativeElement.textContent.trim();

                // The selected entry must be a KbqVirtualOption produced by the factory,
                // and its viewValue must come from the factory-supplied `_viewValue`.
                expect(instance.select().selectionModel!.selected[0]).toBeInstanceOf(KbqVirtualOption);
                expect(triggerText).toBe(target.name);
            });

            it('should render tag labels via factory for non-rendered values (multiple mode)', async () => {
                const multiFixture = TestBed.createComponent(CdkVirtualScrollMultipleWithFactory);
                const instance = multiFixture.componentInstance;

                instance.values = [instance.options[0], instance.options[instance.options.length - 1]];
                await finishInit(multiFixture);

                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const tags: NodeListOf<HTMLElement> = multiFixture.debugElement
                    .query(By.css('.kbq-select__matcher'))
                    .nativeElement.querySelectorAll('kbq-tag');

                expect(tags.length).toBe(2);
                const tagTexts = Array.from(tags).map((tag) => tag.textContent!.trim());

                expect(tagTexts).toContain(instance.options[0].name);
                expect(tagTexts).toContain(instance.options[instance.options.length - 1].name);
            });

            it('should honour per-value disabled returned by the factory', async () => {
                const multiFixture = TestBed.createComponent(CdkVirtualScrollMultipleWithFactory);
                const instance = multiFixture.componentInstance;

                // Mark the last selected value as disabled via the factory.
                instance.virtualOptionFactory = (v: CityOption) =>
                    new KbqVirtualOption(v, v.id === instance.options[instance.options.length - 1].id, v.name);
                instance.values = [instance.options[0], instance.options[instance.options.length - 1]];
                await finishInit(multiFixture);

                multiFixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const selected = instance.select().selectionModel!.selected;
                const disabledStates = selected.map((opt) => opt.disabled);

                expect(disabledStates).toContain(true);
                expect(disabledStates).toContain(false);
            });

            it('should keep using raw value when virtualOptionFactory is not provided (primitive backward compat)', async () => {
                // testInstance already uses primitive string OPTIONS without virtualOptionFactory.
                testInstance.values = [OPTIONS[0]];
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                testInstance.select().open();
                await finishInit(fixture);

                const tags: NodeListOf<HTMLElement> = fixture.debugElement
                    .query(By.css('.kbq-select__matcher'))
                    .nativeElement.querySelectorAll('kbq-tag');

                expect(tags.length).toBeGreaterThan(0);
                expect(tags[0].textContent!.trim()).toBe(OPTIONS[0]);
            });

            it('should read viewValue from DOM for currently-rendered KbqOption under virtual scroll', async () => {
                // After dropping the `if (parent?.withVirtualScroll) return this.value` branch,
                // a rendered KbqOption with an object value and `{{ option.name }}` template
                // must expose its DOM textContent as viewValue, not the raw object.
                const singleFixture = TestBed.createComponent(CdkVirtualScrollSingleSelectWithFactory);
                const instance = singleFixture.componentInstance;

                await finishInit(singleFixture);
                instance.select().open();
                await finishInit(singleFixture);

                const renderedOption = instance.select().options.first;

                expect(renderedOption.viewValue).toBe(instance.options[renderedOption.value.id].name);
            });
        });

        describe('filtering the data source', () => {
            const getMatcherText = (componentFixture: ComponentFixture<unknown>): string =>
                componentFixture.debugElement.query(By.css('.kbq-select__matcher')).nativeElement.textContent.trim();

            const isPlaceholderRendered = (componentFixture: ComponentFixture<unknown>): boolean =>
                !!componentFixture.debugElement.query(By.css('.kbq-select__placeholder'));

            /** Narrows the source down to a window that excludes the selected option and recycles its view. */
            const filterOut = (instance: CdkVirtualScrollFilteredSelect | CdkVirtualScrollFilteredMultiSelect) => {
                instance.visible = instance.options.slice(60, 100);
            };

            it('should keep the trigger label when the selected option is filtered out', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);
                instance.control.setValue(instance.options[2]);
                await finishInit(fixture);

                filterOut(instance);
                await finishInit(fixture);

                expect(getMatcherText(fixture)).toBe(instance.options[2].name);
                expect(instance.select().empty()).toBe(false);
            });

            it('should render the custom trigger while the selected option is filtered out', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelectWithCustomTrigger);
                const instance = fixture.componentInstance;

                await finishInit(fixture);
                instance.control.setValue(instance.options[2]);
                await finishInit(fixture);

                filterOut(instance);
                await finishInit(fixture);

                expect(getMatcherText(fixture)).toBe(`Custom: ${instance.options[2].name}`);
                expect(isPlaceholderRendered(fixture)).toBe(false);
            });

            it('should keep tags when the selected options are filtered out', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredMultiSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);
                instance.control.setValue([instance.options[2], instance.options[5]]);
                await finishInit(fixture);

                filterOut(instance);
                await finishInit(fixture);

                const tagTexts = Array.from(
                    fixture.debugElement.query(By.css('.kbq-select__matcher')).nativeElement.querySelectorAll('kbq-tag')
                ).map((tag) => (tag as HTMLElement).textContent!.trim());

                expect(tagTexts).toEqual([instance.options[2].name, instance.options[5].name]);
            });

            it('should not show another item label while option views are recycled', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);
                instance.control.setValue(instance.options[2]);
                await finishInit(fixture);

                filterOut(instance);
                // The very first pass after the source changed: the option views have been re-bound to other
                // items, while the selection is only re-resolved in a microtask.
                fixture.detectChanges();

                expect(getMatcherText(fixture)).toBe(instance.options[2].name);

                await vi.runOnlyPendingTimersAsync();
            });

            it('should report the selected option, not the recycled one, while option views are recycled', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);
                instance.control.setValue(instance.options[2]);
                await finishInit(fixture);

                filterOut(instance);
                // Same window as above: the views already belong to other items, the selection is
                // only re-resolved in a microtask. Consumers read these getters synchronously.
                fixture.detectChanges();

                expect((instance.select().selected as KbqVirtualOption).value).toBe(instance.options[2]);
                expect(instance.select().firstSelected!.value).toBe(instance.options[2]);
                // The selected option is no longer rendered, so the key manager must not activate it.
                expect(instance.select().firstFiltered).toBe(true);

                await vi.runOnlyPendingTimersAsync();
            });

            it('should keep rendering the selected label when compareWith throws for a recycled view', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);
                instance.control.setValue(instance.options[2]);
                await finishInit(fixture);

                const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

                // A comparator that only handles the values it considers equal, like a consumer
                // reading a field that is absent on some of the items.
                instance.compareWith = (a: CityOption | null, b: CityOption | null) => {
                    if (a?.id !== b?.id) {
                        throw new Error('unsupported pair');
                    }

                    return true;
                };

                filterOut(instance);

                expect(() => fixture.detectChanges()).not.toThrow();
                expect(getMatcherText(fixture)).toBe(instance.options[2].name);
                expect(warnSpy).toHaveBeenCalled();

                await vi.runOnlyPendingTimersAsync();
                warnSpy.mockRestore();
            });

            it('should reselect the rendered option when the filter is cleared', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);
                instance.control.setValue(instance.options[2]);
                await finishInit(fixture);

                filterOut(instance);
                await finishInit(fixture);

                instance.visible = [...instance.options];
                await finishInit(fixture);

                const selected = instance.select().selectionModel!.selected;

                expect(selected.length).toBe(1);
                expect(selected[0]).toBeInstanceOf(KbqOption);
                expect(selected[0].value).toBe(instance.options[2]);
            });

            it('should clear the trigger when the value is reset while the source is filtered', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);
                instance.control.setValue(instance.options[2]);
                await finishInit(fixture);

                filterOut(instance);
                await finishInit(fixture);

                instance.control.setValue(null);
                await finishInit(fixture);

                expect(instance.select().empty()).toBe(true);
                expect(isPlaceholderRendered(fixture)).toBe(true);
            });

            it('should render the label via factory for a value missing from the filtered source', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                // Server-side search: the value was never part of the currently loaded page of data.
                instance.visible = instance.options.slice(0, 20);
                await finishInit(fixture);

                instance.control.setValue(instance.options[100]);
                await finishInit(fixture);

                expect(getMatcherText(fixture)).toBe(instance.options[100].name);
            });

            it('should not select a value missing from the source when no virtualOptionFactory is provided', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                // Nothing can resolve the value: it was never rendered, it is absent from the source,
                // and there is neither a factory nor `showPreselectedValues` to build a label from it.
                instance.virtualOptionFactory = undefined;
                instance.visible = instance.options.slice(0, 20);
                await finishInit(fixture);

                instance.control.setValue(instance.options[100]);
                await finishInit(fixture);

                expect(instance.select().empty()).toBe(true);
                expect(isPlaceholderRendered(fixture)).toBe(true);
            });
        });

        describe('active option under view recycling', () => {
            it('should clear active state when the active option view is recycled on scroll', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);

                instance.select().open();
                await finishInit(fixture);

                const viewport = instance.select().virtualScrollViewport()!;
                const initialRange = viewport.getRenderedRange();

                expect(initialRange.end).toBeGreaterThan(0);

                // Activate the first option (mirrors opening a select or hovering an option).
                instance.select().keyManager.setFirstItemActive();
                fixture.detectChanges();

                const initialFirstOption = instance.select().options.first;

                expect(initialFirstOption.active).toBe(true);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(1);

                // Scroll past the initially rendered window so CdkVirtualForOf recycles the active option's view.
                const nextStart = initialRange.end + 5;
                const nextEnd = nextStart + (initialRange.end - initialRange.start);

                viewport.setRenderedRange({ start: nextStart, end: nextEnd });
                await finishInit(fixture);

                expect(instance.select().options.toArray()).toContain(initialFirstOption);
                expect(initialFirstOption.active).toBe(false);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(0);
                expect(instance.select().keyManager.activeItem).toBeNull();
                expect(instance.select().keyManager.activeItemIndex).toBe(-1);
            });

            it('should clear keyManager activeItem when an index trackBy updates the active option in place', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollTrackByIndexSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);

                instance.select().open();
                await finishInit(fixture);

                instance.select().keyManager.setFirstItemActive();
                fixture.detectChanges();

                const initialFirstOption = instance.select().options.first;
                const optionsChangesSpy = vi.fn();

                instance.select().options.changes.subscribe(optionsChangesSpy);

                expect(initialFirstOption.active).toBe(true);
                expect(instance.select().keyManager.activeItem).toBe(initialFirstOption);

                // Replace the data source with different items at the same indices so CdkVirtualForOf updates
                // views in place via `trackByIndex` without emitting `options.changes`.
                instance.visible = instance.options.slice(20);
                await finishInit(fixture);

                expect(optionsChangesSpy).not.toHaveBeenCalled();
                expect(instance.select().options.first).toBe(initialFirstOption);
                expect(initialFirstOption.active).toBe(false);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(0);
                expect(instance.select().keyManager.activeItem).toBeNull();
                expect(instance.select().keyManager.activeItemIndex).toBe(-1);
            });

            it('should keep active state while the active option stays in the rendered range', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);

                instance.select().open();
                await finishInit(fixture);

                const viewport = instance.select().virtualScrollViewport()!;
                const initialRange = viewport.getRenderedRange();
                const targetOption = instance.select().options.toArray()[2];

                instance.select().keyManager.setActiveItem(targetOption);
                fixture.detectChanges();

                expect(targetOption.active).toBe(true);

                // Shift the rendered range while keeping index 2 rendered.
                viewport.setRenderedRange({ start: 1, end: initialRange.end + 1 });
                await finishInit(fixture);

                expect(targetOption.active).toBe(true);
                expect(instance.select().keyManager.activeItem).toBe(targetOption);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(1);
            });

            it('should allow activating a recycled option again via mouseenter after scroll', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);

                instance.select().open();
                await finishInit(fixture);

                const viewport = instance.select().virtualScrollViewport()!;
                const initialRange = viewport.getRenderedRange();

                instance.select().keyManager.setFirstItemActive();
                fixture.detectChanges();

                const nextStart = initialRange.end + 5;
                const nextEnd = nextStart + (initialRange.end - initialRange.start);

                viewport.setRenderedRange({ start: nextStart, end: nextEnd });
                await finishInit(fixture);

                const renderedOptions = overlayContainerElement.querySelectorAll<HTMLElement>('kbq-option');

                dispatchFakeEvent(renderedOptions[0], 'mouseenter');
                fixture.detectChanges();

                const activeElements = overlayContainerElement.querySelectorAll('kbq-option.kbq-active');

                expect(activeElements.length).toBe(1);
                expect(activeElements[0]).toBe(renderedOptions[0]);
                expect(instance.select().keyManager.activeItem).toBe(instance.select().options.first);
            });

            it('should clear active state when the active option leaves the rendered range without recycling', async () => {
                testInstance.select().open();
                await finishInit(fixture);

                const viewport = testInstance.viewport();
                const initialRange = viewport.getRenderedRange();

                testInstance.select().keyManager.setFirstItemActive();
                fixture.detectChanges();

                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(1);

                const nextStart = initialRange.end + 5;
                const nextEnd = nextStart + (initialRange.end - initialRange.start);

                viewport.setRenderedRange({ start: nextStart, end: nextEnd });
                await finishInit(fixture);

                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(0);
                expect(testInstance.select().keyManager.activeItem).toBeNull();
                expect(testInstance.select().keyManager.activeItemIndex).toBe(-1);
            });

            it('should keep active state on equal-value immutable refresh with id trackBy and compareWith', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollTrackByIdSelect);
                const instance = fixture.componentInstance;

                await finishInit(fixture);

                instance.select().open();
                await finishInit(fixture);

                const targetOption = instance.select().options.toArray()[2];

                instance.select().keyManager.setActiveItem(targetOption);
                fixture.detectChanges();

                expect(targetOption.active).toBe(true);
                expect(instance.select().keyManager.activeItemIndex).toBe(2);

                // Replace value object references for the same logical items.
                instance.visible = instance.visible.map((option) => ({ ...option }));
                await finishInit(fixture);

                expect(targetOption.active).toBe(true);
                expect(instance.select().keyManager.activeItem).toBe(targetOption);
                expect(instance.select().keyManager.activeItemIndex).toBe(2);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(1);
            });

            it('should keep active state on equal-value refresh and reconcile keyManager on value change without virtual scroll', () => {
                const fixture = TestBed.createComponent(NonVirtualRebindSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();

                const targetOption = instance.select().options.toArray()[1];

                instance.select().keyManager.setActiveItem(targetOption);
                fixture.detectChanges();

                expect(targetOption.active).toBe(true);

                // Equal-value immutable refresh keeps active state and keyManager intact.
                instance.items = instance.items.map((option) => ({ ...option }));
                fixture.detectChanges();

                expect(targetOption.active).toBe(true);
                expect(instance.select().keyManager.activeItem).toBe(targetOption);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(1);

                // Genuine in-place value change (index-tracked) resets active state and reconciles keyManager.
                instance.trackByIndex = true;
                fixture.detectChanges();

                const indexTrackedOption = instance.select().options.toArray()[1];

                instance.select().keyManager.setActiveItem(indexTrackedOption);
                fixture.detectChanges();

                instance.items = [
                    { id: 10, name: 'Tenth' },
                    { id: 11, name: 'Eleventh' },
                    { id: 12, name: 'Twelfth' }
                ];
                fixture.detectChanges();

                expect(indexTrackedOption.active).toBe(false);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(0);
                expect(instance.select().keyManager.activeItem).toBeNull();
                expect(instance.select().keyManager.activeItemIndex).toBe(-1);
            });

            it('should re-apply the selection when an index-tracked option view is rebound to another value', async () => {
                const fixture = TestBed.createComponent(NonVirtualRebindSelect);
                const instance = fixture.componentInstance;

                instance.trackByIndex = true;
                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();

                (overlayContainerElement.querySelectorAll('kbq-option')[1] as HTMLElement).click();
                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();

                expect(instance.select().options.toArray()[1].selected).toBe(true);

                // Same-length replacement: index 0 now carries the selected id 1, index 1 carries id 10.
                instance.items = [
                    { id: 1, name: 'Second' },
                    { id: 10, name: 'Tenth' },
                    { id: 11, name: 'Eleventh' }
                ];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                const rebound = instance.select().options.toArray();

                expect(rebound[0].selected).toBe(true);
                expect(rebound[1].selected).toBe(false);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-selected').length).toBe(1);

                // Same-length replacement with no matching value leaves no option marked.
                instance.items = [
                    { id: 10, name: 'Tenth' },
                    { id: 11, name: 'Eleventh' },
                    { id: 12, name: 'Twelfth' }
                ];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(
                    instance
                        .select()
                        .options.toArray()
                        .some((option) => option.selected)
                ).toBe(false);
            });

            it('should re-apply the multiple selection when index-tracked option views are rebound to other values', async () => {
                const fixture = TestBed.createComponent(NonVirtualRebindMultiSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();

                const rendered = overlayContainerElement.querySelectorAll('kbq-option');

                (rendered[1] as HTMLElement).click();
                (rendered[2] as HTMLElement).click();
                fixture.detectChanges();

                expect(
                    instance
                        .select()
                        .options.toArray()
                        .map((option) => option.selected)
                ).toEqual([false, true, true]);

                // Same-length replacement: selected ids 2 and 1 move to indices 0 and 1, index 2 carries id 9.
                instance.items = [
                    { id: 2, name: 'Third' },
                    { id: 1, name: 'Second' },
                    { id: 9, name: 'Ninth' }
                ];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(
                    instance
                        .select()
                        .options.toArray()
                        .map((option) => option.selected)
                ).toEqual([true, true, false]);
                expect(
                    Array.from(overlayContainerElement.querySelectorAll('kbq-option.kbq-selected')).map((option) =>
                        option.textContent?.trim()
                    )
                ).toEqual(['Third', 'Second']);

                // Same-length replacement with no matching value leaves no option marked.
                instance.items = [
                    { id: 9, name: 'Ninth' },
                    { id: 10, name: 'Tenth' },
                    { id: 11, name: 'Eleventh' }
                ];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(
                    instance
                        .select()
                        .options.toArray()
                        .some((option) => option.selected)
                ).toBe(false);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-selected').length).toBe(0);
            });

            it('should keep the selection on an equal-value immutable refresh tracked by id', async () => {
                const fixture = TestBed.createComponent(NonVirtualRebindSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();

                (overlayContainerElement.querySelectorAll('kbq-option')[1] as HTMLElement).click();
                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();

                const selectedOption = instance.select().options.toArray()[1];

                expect(selectedOption.selected).toBe(true);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-selected').length).toBe(1);

                // Fresh objects with the same ids, tracked by `option.id`: the option views stay.
                instance.items = instance.items.map((item) => ({ ...item }));
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(instance.select().options.toArray()[1]).toBe(selectedOption);
                expect(selectedOption.selected).toBe(true);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-selected').length).toBe(1);
            });

            it('should not re-apply the selection when refreshes produce values equal by compareWith', async () => {
                const fixture = TestBed.createComponent(NonVirtualRebindSelect);
                const instance = fixture.componentInstance;
                const select = instance.select;

                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                select().open();
                fixture.detectChanges();

                (overlayContainerElement.querySelectorAll('kbq-option')[1] as HTMLElement).click();
                fixture.detectChanges();
                await Promise.resolve();

                select().open();
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                const applySpy = vi.spyOn(select() as any, 'setSelectionByValue');
                const changedSpy = vi.fn();

                select().selectionModel!.changed.subscribe(changedSpy);

                instance.items = instance.items.map((item) => ({ ...item }));
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(applySpy).not.toHaveBeenCalled();
                expect(changedSpy).not.toHaveBeenCalled();
                expect(select().options.toArray()[1].selected).toBe(true);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-selected').length).toBe(1);
            });

            it('should apply the selection once when options are added', async () => {
                const fixture = TestBed.createComponent(NonVirtualRebindSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                instance.select().open();
                fixture.detectChanges();

                (overlayContainerElement.querySelectorAll('kbq-option')[1] as HTMLElement).click();
                fixture.detectChanges();
                await Promise.resolve();

                instance.select().open();
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                const select = instance.select();
                const applySpy = vi.spyOn(select as any, 'setSelectionByValue');

                instance.items = [...instance.items, { id: 3, name: 'Fourth' }];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(applySpy).toHaveBeenCalledTimes(1);
                expect(select.options.toArray()[1].selected).toBe(true);
            });

            it('should apply the selection once when adding an option rebinds another view to the selected value', async () => {
                const fixture = TestBed.createComponent(NonVirtualRebindSelect);
                const instance = fixture.componentInstance;

                instance.trackByIndex = true;
                fixture.detectChanges();
                await Promise.resolve();

                instance.select().open();
                fixture.detectChanges();

                instance.select().options.toArray()[1].select();
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                const select = instance.select();
                const applySpy = vi.spyOn(select as any, 'setSelectionByValue');

                instance.items = [
                    { id: 1, name: 'Second' },
                    { id: 10, name: 'Tenth' },
                    { id: 11, name: 'Eleventh' },
                    { id: 12, name: 'Twelfth' }
                ];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(applySpy).toHaveBeenCalledTimes(1);
                expect(select.options.toArray()[0].selected).toBe(true);
            });

            it('should settle when option values are fresh objects on every change detection', async () => {
                const fixture = TestBed.createComponent(FreshObjectSelect);
                const select = fixture.componentInstance.select;

                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                const applySpy = vi.spyOn(select() as any, 'setSelectionByValue');

                for (let pass = 0; pass < 3; pass++) {
                    fixture.detectChanges();
                    await Promise.resolve();
                }

                expect(applySpy).not.toHaveBeenCalled();
                expect(
                    select()
                        .options.toArray()
                        .map((option) => option.selected)
                ).toEqual([false, false, false]);
            });

            it('should keep a selected option marked when option values are fresh objects on every change detection', async () => {
                const fixture = TestBed.createComponent(FreshObjectSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();

                instance.select().options.toArray()[1].select();
                fixture.detectChanges();
                await Promise.resolve();

                for (let pass = 0; pass < 3; pass++) {
                    fixture.detectChanges();
                    await Promise.resolve();
                }

                fixture.detectChanges();

                expect(instance.select().options.toArray()[1].selected).toBe(true);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-selected').length).toBe(1);
            });

            it('should detach a fresh object into a virtual option when showPreselectedValues is true', async () => {
                const fixture = TestBed.createComponent(FreshObjectShowPreselectedSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();

                instance.select().options.toArray()[1].select();
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                expect(instance.select().options.toArray()[1].selected).toBe(false);

                const selected = instance.select().selected as KbqVirtualOption;

                expect(selected).toBeInstanceOf(KbqVirtualOption);
                expect(selected.value).toEqual({ id: 1, name: 'Second' });
            });

            it('should leave no option marked when a primitive option value is rebound to another value', async () => {
                const fixture = TestBed.createComponent(PrimitiveRebindSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();

                instance.select().options.toArray()[1].select();
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                instance.items = ['x', 'y', 'z'];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(
                    instance
                        .select()
                        .options.toArray()
                        .map((option) => [option.value, option.selected])
                ).toEqual([
                    ['x', false],
                    ['y', false],
                    ['z', false]
                ]);
            });

            it('should leave no option marked when a selected object is replaced in place', async () => {
                const fixture = TestBed.createComponent(IndexTrackedObjectSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();
                await Promise.resolve();

                instance.select().open();
                fixture.detectChanges();

                instance.select().options.toArray()[1].select();
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                expect(instance.select().options.toArray()[1].selected).toBe(true);

                instance.items = [
                    { id: 0, name: 'First' },
                    { id: 3, name: 'Eleventh' },
                    { id: 2, name: 'Third' }
                ];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                expect(
                    instance
                        .select()
                        .options.toArray()
                        .map((option) => [option.value.name, option.selected])
                ).toEqual([
                    ['First', false],
                    ['Eleventh', false],
                    ['Third', false]
                ]);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-selected').length).toBe(0);
            });

            it('should leave no option marked when a custom-comparator selected option is replaced in place', async () => {
                const fixture = TestBed.createComponent(NonVirtualRebindSelect);
                const instance = fixture.componentInstance;

                instance.trackByIndex = true;
                fixture.detectChanges();
                await Promise.resolve();

                instance.select().open();
                fixture.detectChanges();

                instance.select().options.toArray()[1].select();
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                expect(instance.select().options.toArray()[1].selected).toBe(true);

                instance.items = [
                    { id: 10, name: 'Tenth' },
                    { id: 11, name: 'Eleventh' },
                    { id: 12, name: 'Twelfth' }
                ];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();
                await Promise.resolve();

                expect(
                    instance
                        .select()
                        .options.toArray()
                        .map((option) => option.selected)
                ).toEqual([false, false, false]);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-selected').length).toBe(0);
            });

            it('should not pass null-valued options to compareWith when option values change in place', async () => {
                const fixture = TestBed.createComponent(ValueLessOptionRebindSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();
                await Promise.resolve();

                const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

                try {
                    instance.items = [
                        { id: 0, name: 'First' },
                        { id: 1, name: 'Second' },
                        { id: 2, name: 'Third' }
                    ];
                    fixture.detectChanges();
                    await Promise.resolve();

                    expect(warn).not.toHaveBeenCalled();
                } finally {
                    warn.mockRestore();
                }
            });

            it('should keep a selected null-valued option when sibling option values change in place', async () => {
                const fixture = TestBed.createComponent(NullOptionRebindSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();
                await Promise.resolve();

                instance.select().open();
                fixture.detectChanges();

                instance.select().options.toArray()[0].select();
                fixture.detectChanges();
                await Promise.resolve();

                instance.values = [null, 'x', 'b'];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(instance.select().options.toArray()[0].selected).toBe(true);
                expect(instance.select().value()).toEqual([null]);
            });

            it('should select every matching option when a multi-select model repeats null', async () => {
                const fixture = TestBed.createComponent(DuplicateNullMultiSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();
                await Promise.resolve();

                instance.control.setValue([null, 'pizza-1', null]);
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(
                    instance
                        .select()
                        .options.toArray()
                        .map((option) => option.selected)
                ).toEqual([true, true, true]);
            });

            it('should mark distinct options for model values equal by compareWith in a multi-select', async () => {
                const fixture = TestBed.createComponent(DuplicateNameMultiSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                instance.select().open();
                fixture.detectChanges();
                await Promise.resolve();

                instance.control.setValue([
                    { id: 1, name: 'Apple' },
                    { id: 4, name: 'Apple' }
                ]);
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(
                    instance
                        .select()
                        .options.toArray()
                        .map((option) => [option.value.id, option.selected])
                ).toEqual([
                    [1, true],
                    [4, true]
                ]);
            });

            it('should keep the selected duplicate when another option becomes equal by compareWith', async () => {
                const fixture = TestBed.createComponent(DuplicateMatchRebindSelect);
                const instance = fixture.componentInstance;

                fixture.detectChanges();
                await Promise.resolve();

                instance.select().open();
                fixture.detectChanges();

                instance.select().options.toArray()[1].select();
                fixture.detectChanges();
                await Promise.resolve();

                instance.items = [
                    { id: 4, name: 'Apple' },
                    { id: 2, name: 'Apple' },
                    { id: 3, name: 'Banana' }
                ];
                fixture.detectChanges();
                await Promise.resolve();
                fixture.detectChanges();

                expect(instance.select().options.toArray()[0].selected).toBe(false);
                expect(instance.select().options.toArray()[1].selected).toBe(true);
            });

            it('should clear active state when an index trackBy recycles onto an equal primitive value or unbound value', async () => {
                for (const bindValue of [true, false]) {
                    const fixture = TestBed.createComponent(CdkVirtualScrollDuplicateValueSelect);
                    const instance = fixture.componentInstance;

                    instance.bindValue = bindValue;
                    await finishInit(fixture);

                    instance.select().open();
                    await finishInit(fixture);

                    instance.select().keyManager.setFirstItemActive();
                    fixture.detectChanges();

                    const initialFirstOption = instance.select().options.first;
                    const optionsChangesSpy = vi.fn();

                    instance.select().options.changes.subscribe(optionsChangesSpy);

                    expect(initialFirstOption.active).toBe(true);

                    // Slice by 3 so index 0 moves from id 0 (categoryId 0) to id 3 (categoryId 0) in place.
                    instance.visible = instance.options.slice(3);
                    await finishInit(fixture);

                    expect(optionsChangesSpy).not.toHaveBeenCalled();
                    expect(instance.select().options.first).toBe(initialFirstOption);
                    expect(initialFirstOption.active).toBe(false);
                    expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(0);
                    expect(instance.select().keyManager.activeItem).toBeNull();
                    expect(instance.select().keyManager.activeItemIndex).toBe(-1);

                    fixture.destroy();
                }
            });

            it('should not restore stale active highlight when a cached view re-attaches with the same value', async () => {
                const fixture = TestBed.createComponent(CdkVirtualScrollFilteredSelect);
                const instance = fixture.componentInstance;
                const smallList = instance.options.slice(0, 5);

                instance.visible = [...smallList];
                await finishInit(fixture);

                instance.select().open();
                await finishInit(fixture);

                instance.select().keyManager.setFirstItemActive();
                fixture.detectChanges();

                const initialFirstOption = instance.select().options.first;

                expect(initialFirstOption.active).toBe(true);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(1);

                // Detach only the active view into the default LIFO template cache.
                instance.visible = smallList.slice(1);
                await finishInit(fixture);

                expect(instance.select().keyManager.activeItem).toBeNull();

                // Restore the list so the LIFO cache re-attaches that exact cached view with the same value.
                instance.visible = [...smallList];
                await finishInit(fixture);

                expect(instance.select().options.first).toBe(initialFirstOption);
                expect(initialFirstOption.active).toBe(false);
                expect(overlayContainerElement.querySelectorAll('kbq-option.kbq-active').length).toBe(0);
                expect(instance.select().keyManager.activeItem).toBeNull();
                expect(instance.select().keyManager.activeItemIndex).toBe(-1);
            });
        });
    });

    describe('ErrorStateMatcher', () => {
        describe(ErrorStateMatcher.name, () => {
            it('should not be in error state initially when invalid but untouched', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);

                fixture.detectChanges();

                expect(fixture.componentInstance.select().errorState()).toBe(false);
            });

            it('should be in error state when invalid and touched', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);

                fixture.detectChanges();

                fixture.componentInstance.form.controls.select.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().errorState()).toBe(true);
            });

            it('should be in error state when form is submitted and control is invalid', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);

                fixture.detectChanges();

                getSubmitButton(fixture).click();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and update errorState on blur', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);
                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.select().errorState()).toBe(false);

                getSelectElement(fixture).dispatchEvent(new Event('blur'));
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.select().errorState()).toBe(true);
            });
        });

        describe(ShowOnFormSubmitErrorStateMatcher.name, () => {
            it('should not be in error state when invalid and touched but form not submitted', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.componentInstance.form.controls.select.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().errorState()).toBe(false);
            });

            it('should be in error state after form is submitted when invalid', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.detectChanges();

                getSubmitButton(fixture).click();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and NOT update errorState on blur', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.detectChanges();

                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.select().errorState()).toBe(false);

                getSelectElement(fixture).dispatchEvent(new Event('blur'));
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.select().errorState()).toBe(false);
            });
        });

        describe(ShowOnControlDirtyErrorStateMatcher.name, () => {
            it('should not be in error state when invalid but pristine', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().errorState()).toBe(false);
            });

            it('should be in error state when invalid and dirty', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.componentInstance.form.controls.select.markAsDirty();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and NOT update errorState on blur', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.detectChanges();

                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.select().errorState()).toBe(false);

                getSelectElement(fixture).dispatchEvent(new Event('blur'));
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.select().errorState()).toBe(false);
            });
        });

        describe('custom ErrorStateMatcher', () => {
            it('should override errorStateMatcher by kbqErrorStateMatcherProvider', () => {
                const fixture = createComponent(SelectWithDIErrorStateMatcher);

                expect(fixture.componentInstance.select().errorState()).toBe(true);

                fixture.componentInstance.form.controls.select.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().errorState()).toBe(false);
            });

            it('should use custom errorStateMatcher logic', () => {
                const fixture = createComponent(SelectWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = customErrorStateMatcher;
                fixture.detectChanges();

                expect(fixture.componentInstance.select().errorState()).toBe(true);

                fixture.componentInstance.form.controls.select.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.select().errorState()).toBe(false);
            });
        });
    });

    describe('with showPreselectedValues', () => {
        describe('single select', () => {
            let fixture: ComponentFixture<SelectWithShowPreselectedValuesSingle>;
            let testInstance: SelectWithShowPreselectedValuesSingle;

            beforeEach(async () => {
                configureKbqSelectTestingModule([SelectWithShowPreselectedValuesSingle]);
                fixture = TestBed.createComponent(SelectWithShowPreselectedValuesSingle);
                testInstance = fixture.componentInstance;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();
            });

            it('should add an unmatched value as KbqVirtualOption when showPreselectedValues is true', async () => {
                const selected = testInstance.select().selected as KbqVirtualOption;

                expect(selected).toBeInstanceOf(KbqVirtualOption);
                expect(selected.value).toBe('unknown-value');
            });

            it('should display the preselected value in the trigger', async () => {
                const matcherText = fixture.debugElement.query(By.css('.kbq-select__matcher-text')).nativeElement;

                expect(matcherText.textContent).toContain('unknown-value');
            });

            it('should not add an unmatched value to selection when showPreselectedValues is false', async () => {
                testInstance.showPreselectedValues = false;
                fixture.detectChanges();
                testInstance.control.setValue('another-unknown');
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(testInstance.select().empty()).toBe(true);
            });

            it('should use KbqOption (not KbqVirtualOption) when value matches an existing option', async () => {
                testInstance.control.setValue('pizza');
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                const selected = testInstance.select().selected;

                expect(selected).not.toBeInstanceOf(KbqVirtualOption);
                expect((selected as KbqOption).viewValue).toBe('Pizza');
            });

            it('should update preselected value when control value changes to another unmatched value', async () => {
                testInstance.control.setValue('new-unknown');
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                const selected = testInstance.select().selected as KbqVirtualOption;

                expect(selected).toBeInstanceOf(KbqVirtualOption);
                expect(selected.value).toBe('new-unknown');
            });
        });

        describe('multiple select', () => {
            let fixture: ComponentFixture<SelectWithShowPreselectedValuesMultiple>;
            let testInstance: SelectWithShowPreselectedValuesMultiple;

            beforeEach(async () => {
                configureKbqSelectTestingModule([SelectWithShowPreselectedValuesMultiple]);
                fixture = TestBed.createComponent(SelectWithShowPreselectedValuesMultiple);
                testInstance = fixture.componentInstance;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();
            });

            it('should add unmatched values as KbqVirtualOption instances', async () => {
                const selected = testInstance.select().selected as KbqVirtualOption[];

                expect(selected.length).toBe(3);

                const unknownOptions = selected.filter((o) => o instanceof KbqVirtualOption);

                expect(unknownOptions.length).toBe(2);
                expect(unknownOptions[0].value).toBe('unknown-value-1');
                expect(unknownOptions[1].value).toBe('unknown-value-2');
            });

            it('should use KbqOption for values that match existing options', async () => {
                const selected = testInstance.select().selected as KbqVirtualOption[];
                const matchedOption = selected.find((o) => o.value === 'pizza');

                expect(matchedOption).not.toBeInstanceOf(KbqVirtualOption);
                expect(matchedOption).toBeInstanceOf(KbqOption);
            });

            it('should not add unmatched values to selection when showPreselectedValues is false', async () => {
                testInstance.showPreselectedValues = false;
                fixture.detectChanges();
                testInstance.control.setValue(['unknown-value']);
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(testInstance.select().empty()).toBe(true);
            });

            it('should not render the select-all row, since a preselected value may be invisible to it', async () => {
                testInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(document.querySelector('.kbq-select__select-all')).toBeNull();
            });
        });
    });

    describe('with asynchronously loaded options', () => {
        let fixture: ComponentFixture<SelectWithAsyncOptions>;
        let testInstance: SelectWithAsyncOptions;

        /** Opens the panel and loads the first page, as an infinite-paging consumer would. */
        async function openPanelWithFirstPage() {
            testInstance.select().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            testInstance.loadPage(0);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        }

        beforeEach(async () => {
            configureKbqSelectTestingModule([SelectWithAsyncOptions]);
            fixture = TestBed.createComponent(SelectWithAsyncOptions);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        });

        it('should render the trigger label before any option is rendered', async () => {
            const triggerText = fixture.debugElement.query(By.css('.kbq-select__matcher-text')).nativeElement
                .textContent;

            expect(testInstance.select().selectionModel!.selected[0]).toBeInstanceOf(KbqVirtualOption);
            expect(triggerText.trim()).toBe('Option #0');
        });

        it('should not keep an unmatched value without showPreselectedValues, even with a factory', async () => {
            // The factory only says *how* to render an unresolved value. Without virtual scroll the whole
            // list is rendered, so `showPreselectedValues` stays the opt-in for *whether* to render it.
            testInstance.showPreselectedValues = false;
            fixture.detectChanges();
            testInstance.value = { id: 100, name: 'Option #100' };
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(testInstance.select().empty()).toBe(true);
            expect(fixture.debugElement.query(By.css('.kbq-select__placeholder'))).toBeTruthy();
        });

        it('should replace the preselected virtual option with the matching one once it is rendered', async () => {
            await openPanelWithFirstPage();

            const selected = testInstance.select().selectionModel!.selected[0];

            expect(selected).not.toBeInstanceOf(KbqVirtualOption);
            expect(selected.value.id).toBe(0);
        });

        it('should keep the active item when options are appended while the panel is open', async () => {
            await openPanelWithFirstPage();

            const activeOption = testInstance.select().options.toArray()[7];

            testInstance.select().keyManager.setActiveItem(activeOption);
            fixture.detectChanges();

            testInstance.loadPage(1);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(testInstance.select().keyManager.activeItem === activeOption).toBe(true);
            expect(testInstance.select().keyManager.activeItem!.value.id).toBe(7);
            expect(testInstance.select().keyManager.activeItemIndex).toBe(7);
        });

        it('should activate the selected option when the options list is replaced', async () => {
            await openPanelWithFirstPage();

            testInstance.select().keyManager.setActiveItem(testInstance.select().options.toArray()[7]);
            fixture.detectChanges();

            // The active option is gone from the new list, so the highlight has to move to the selected one.
            testInstance.options = [
                { id: 100, name: 'Option #100' },
                { id: 0, name: 'Option #0' }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(testInstance.select().keyManager.activeItem!.value.id).toBe(0);
            expect(testInstance.select().keyManager.activeItemIndex).toBe(1);
        });
    });

    describe('with a search field on a closed panel', () => {
        let fixture: ComponentFixture<SelectWithSearchAndPreselectedValue>;
        let testInstance: SelectWithSearchAndPreselectedValue;

        beforeEach(async () => {
            configureKbqSelectTestingModule([SelectWithSearchAndPreselectedValue]);
            fixture = TestBed.createComponent(SelectWithSearchAndPreselectedValue);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        });

        it('should not change the value when the search emits while the panel is closed', async () => {
            expect(testInstance.select().panelOpen).toBe(false);

            // `beforeOpened` consumers reset the search to reload options, and with no options
            // the panel opens with a delay — so this lands while the panel is still closed.
            testInstance.searchCtrl.setValue('');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const triggerText = fixture.debugElement.query(By.css('.kbq-select__matcher-text')).nativeElement
                .textContent;

            expect(testInstance.select().value()).toBe('Unknown');
            expect(triggerText.trim()).toBe('Unknown');
        });

        it('should highlight the first option when the search emits while the panel is open', async () => {
            testInstance.select().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            testInstance.searchCtrl.setValue('');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(testInstance.select().keyManager.activeItemIndex).toBe(0);
            expect(testInstance.select().value()).toBe('Unknown');
        });
    });

    describe('with triggerValuesLimit', () => {
        let fixture: ComponentFixture<MultiSelectWithTriggerValuesLimit>;
        let testInstance: MultiSelectWithTriggerValuesLimit;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelectWithTriggerValuesLimit]);
            fixture = TestBed.createComponent(MultiSelectWithTriggerValuesLimit);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        it('should return all selected options when triggerValuesLimit is not set', async () => {
            testInstance.control.setValue(['steak-0', 'pizza-1', 'tacos-2']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.select().triggerValues.length).toBe(3);
            expect(trigger.querySelectorAll('kbq-tag').length).toBe(3);
        });

        it('should limit triggerValues to triggerValuesLimit when more items are selected', async () => {
            testInstance.triggerValuesLimit = 2;
            fixture.detectChanges();

            testInstance.control.setValue(['steak-0', 'pizza-1', 'tacos-2', 'sandwich-3']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.select().triggerValues.length).toBe(2);
            expect(trigger.querySelectorAll('kbq-tag').length).toBe(2);
        });

        it('should display all selected values when selected count is less than triggerValuesLimit', async () => {
            testInstance.triggerValuesLimit = 5;
            fixture.detectChanges();

            testInstance.control.setValue(['steak-0', 'pizza-1']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.select().triggerValues.length).toBe(2);
            expect(trigger.querySelectorAll('kbq-tag').length).toBe(2);
        });

        it('should display only first N option tags when triggerValuesLimit is set', async () => {
            testInstance.triggerValuesLimit = 2;
            fixture.detectChanges();

            testInstance.control.setValue(['steak-0', 'pizza-1', 'tacos-2']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            const tagTexts = Array.from(trigger.querySelectorAll('kbq-tag'), (tag) => tag.textContent!.trim());

            expect(tagTexts[0]).toContain('Steak');
            expect(tagTexts[1]).toContain('Pizza');
        });

        it('should update displayed tags when triggerValuesLimit changes dynamically', async () => {
            testInstance.control.setValue(['steak-0', 'pizza-1', 'tacos-2', 'sandwich-3']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.select().triggerValues.length).toBe(4);

            testInstance.triggerValuesLimit = 2;
            fixture.detectChanges();

            expect(testInstance.select().triggerValues.length).toBe(2);
            expect(trigger.querySelectorAll('kbq-tag').length).toBe(2);
        });

        it('should show all tags when triggerValuesLimit is removed (set to undefined)', async () => {
            testInstance.triggerValuesLimit = 2;
            testInstance.control.setValue(['steak-0', 'pizza-1', 'tacos-2']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.select().triggerValues.length).toBe(2);

            testInstance.triggerValuesLimit = 0;
            fixture.detectChanges();

            expect(testInstance.select().triggerValues.length).toBe(3);
            expect(trigger.querySelectorAll('kbq-tag').length).toBe(3);
        });
    });

    describe('async validation', () => {
        it('should emit VALID via statusChanges on blur', async () => {
            const fixture = createComponent(SelectControlWithAsyncValidators);
            const { select, control } = fixture.componentInstance;
            const statuses: FormControlStatus[] = [];

            const subscription = control.statusChanges.subscribe((status) => statuses.push(status));

            control.setValue('1');

            expect(control.status).toBe('PENDING');
            expect(statuses).toEqual(['PENDING']);

            await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

            expect(control.status).toBe('VALID');
            expect(statuses).toEqual(['PENDING', 'VALID']);

            select().onBlur();
            await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

            expect(control.status).toBe('VALID');
            expect(statuses).toEqual(['PENDING', 'VALID']);

            subscription.unsubscribe();
        });
    });

    describe('panel width', () => {
        let panelOverlayContainer: OverlayContainer;
        let panelOverlayContainerElement: HTMLElement;

        function createPanelWidthComponent<T>(
            component: Type<T>,
            providers: any[] = [],
            { autoDetect = true }: { autoDetect?: boolean } = {}
        ): ComponentFixture<T> {
            TestBed.configureTestingModule({
                imports: [component],
                providers
            }).compileComponents();
            panelOverlayContainer = TestBed.inject(OverlayContainer);
            panelOverlayContainerElement = panelOverlayContainer.getContainerElement();
            const fixture = TestBed.createComponent<T>(component);

            if (autoDetect) {
                fixture.autoDetectChanges();
            } else {
                fixture.detectChanges();
            }

            return fixture;
        }

        afterEach(() => {
            panelOverlayContainer?.ngOnDestroy();
        });

        it('should set panel width same as trigger by panelWidth attribute', () => {
            const fixture = createPanelWidthComponent(SelectWithPanelWidth);
            const { debugElement, componentInstance } = fixture;

            componentInstance.panelWidth = 'auto';
            fixture.detectChanges();

            // JSDOM doesn't implement getBoundingClientRect layout, so we mock the form field
            // connection container to return a known width (matching the template's style="width: 300px")
            const connectionContainer = debugElement.query(By.css('.kbq-form-field__container'))
                .nativeElement as HTMLElement;
            const spy = vi.spyOn(connectionContainer, 'getBoundingClientRect').mockReturnValue({
                width: 300,
                height: 40,
                top: 0,
                left: 0,
                right: 300,
                bottom: 40,
                x: 0,
                y: 0,
                toJSON: () => {}
            } as DOMRect);

            getSelectDebugElement(debugElement).nativeElement.click();
            fixture.detectChanges();
            spy.mockRestore();
            // 300 - trigger width from the template
            expect((panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement).style.width).toBe(
                '300px'
            );
        });

        it('should set custom panel width by panelWidth attribute', () => {
            const fixture = createPanelWidthComponent(SelectWithPanelWidth);
            const { debugElement, componentInstance } = fixture;

            componentInstance.panelWidth = 344;
            fixture.detectChanges();
            getSelectDebugElement(debugElement).nativeElement.click();
            fixture.detectChanges();
            expect((panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement).style.width).toBe(
                '344px'
            );
        });

        it('should set custom panel width by KBQ_SELECT_OPTIONS provider', () => {
            const fixture = createPanelWidthComponent(BaseSelect, [kbqSelectOptionsProvider({ panelWidth: 537 })]);

            getSelectDebugElement(fixture.debugElement).nativeElement.click();
            fixture.detectChanges();
            expect((panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement).style.width).toBe(
                '537px'
            );
        });

        it('should override panelWidth value by attribute', () => {
            const fixture = createPanelWidthComponent(SelectWithPanelWidth, [
                kbqSelectOptionsProvider({ panelWidth: 222 })
            ]);
            const { debugElement, componentInstance } = fixture;

            componentInstance.panelWidth = 537;
            fixture.detectChanges();
            getSelectDebugElement(debugElement).nativeElement.click();
            fixture.detectChanges();
            expect((panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement).style.width).toBe(
                '537px'
            );
        });

        it('should fall back to panelMinWidth when panelWidth is null', () => {
            const fixture = createPanelWidthComponent(BaseSelect, [
                kbqSelectOptionsProvider({ panelWidth: null, panelMinWidth: 412 })
            ]);

            getSelectDebugElement(fixture.debugElement).nativeElement.click();
            fixture.detectChanges();

            const pane = panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;

            // panelWidth is falsy, so overlayMinWidth should be at least panelMinWidth.
            expect(parseInt(pane.style.minWidth, 10)).toBeGreaterThanOrEqual(412);
        });

        it('should not let panelWidth auto go below panelMinWidth', () => {
            const fixture = createPanelWidthComponent(SelectWithPanelWidth, [
                kbqSelectOptionsProvider({ panelMinWidth: 200 })
            ]);
            const { debugElement, componentInstance } = fixture;

            componentInstance.panelWidth = 'auto';
            fixture.detectChanges();

            const connectionContainer = debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

            vi.spyOn(connectionContainer, 'getBoundingClientRect').mockReturnValue({ width: 150 } as DOMRect);

            getSelectDebugElement(debugElement).nativeElement.click();
            fixture.detectChanges();

            expect((panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement).style.width).toBe(
                '200px'
            );
        });

        it('should not coalesce an explicit null panelMinWidth from KBQ_SELECT_OPTIONS into the default floor', () => {
            const fixture = createPanelWidthComponent(BaseSelect, [
                kbqSelectOptionsProvider({ panelWidth: null, panelMinWidth: null })
            ]);
            const { debugElement } = fixture;
            const connectionContainer = debugElement.query(By.css('.kbq-form-field__container')).nativeElement;

            // Narrower than KBQ_PANEL_DEFAULT_MIN_WIDTH (200): if `defaultOptions.panelMinWidth: null`
            // were wrongly coalesced into the 200px default (a `??` treats `null` and "absent" the
            // same), the panel would floor at 200px instead of following the 100px trigger.
            vi.spyOn(connectionContainer, 'getBoundingClientRect').mockReturnValue({ width: 100 } as DOMRect);

            getSelectDebugElement(debugElement).nativeElement.click();
            fixture.detectChanges();

            expect(
                (panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement).style.minWidth
            ).toBe('100px');
        });

        describe('with search', () => {
            function mockPanelBoundingRect(width: number) {
                return vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
                    this: Element
                ): DOMRect {
                    const w = this.classList?.contains('kbq-select__panel') ? width : 0;

                    return {
                        width: w,
                        height: 0,
                        top: 0,
                        left: 0,
                        right: w,
                        bottom: 0,
                        x: 0,
                        y: 0,
                        toJSON: () => {}
                    } as DOMRect;
                });
            }

            function getPane(): HTMLElement {
                return panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;
            }

            it('should lock panel width to the measured panel width when panelWidth is null', async () => {
                const fixture = createPanelWidthComponent(SelectWithSearchAndPanelWidth, [], { autoDetect: false });
                const spy = mockPanelBoundingRect(412);

                getSelectDebugElement(fixture.debugElement).nativeElement.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('412px');

                spy.mockRestore();
            });

            it('should keep the search-locked width after tracked input changes and reopen', async () => {
                const fixture = createPanelWidthComponent(SelectWithSearchAndPanelWidth, [], { autoDetect: false });
                const spy = mockPanelBoundingRect(412);
                const select = getSelectDebugElement(fixture.debugElement).injector.get(KbqSelect);

                select.open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();
                expect(getPane().style.width).toBe('412px');

                select.close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                fixture.componentInstance.panelMinWidth = 201;
                fixture.detectChanges();

                select.open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('412px');
                spy.mockRestore();
            });

            it('should not override explicitly provided numeric panelWidth', () => {
                const fixture = createPanelWidthComponent(SelectWithSearchAndPanelWidth);

                fixture.componentInstance.panelWidth = 344;
                fixture.detectChanges();

                const spy = mockPanelBoundingRect(412);

                getSelectDebugElement(fixture.debugElement).nativeElement.click();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('344px');

                spy.mockRestore();
            });

            it('should not override an explicit panelWidth of zero', () => {
                const fixture = createPanelWidthComponent(SelectWithSearchAndPanelWidth);

                fixture.componentInstance.panelWidth = 0;
                fixture.detectChanges();

                const spy = mockPanelBoundingRect(412);

                getSelectDebugElement(fixture.debugElement).nativeElement.click();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('0px');

                spy.mockRestore();
            });

            it("should not override panelWidth='auto'", () => {
                const fixture = createPanelWidthComponent(SelectWithSearchAndPanelWidth);

                fixture.componentInstance.panelWidth = 'auto';
                fixture.detectChanges();

                const connectionContainer = fixture.debugElement.query(By.css('.kbq-form-field__container'))
                    .nativeElement as HTMLElement;
                const triggerSpy = vi.spyOn(connectionContainer, 'getBoundingClientRect').mockReturnValue({
                    width: 300,
                    height: 40,
                    top: 0,
                    left: 0,
                    right: 300,
                    bottom: 40,
                    x: 0,
                    y: 0,
                    toJSON: () => {}
                } as DOMRect);
                const panelSpy = mockPanelBoundingRect(412);

                getSelectDebugElement(fixture.debugElement).nativeElement.click();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('300px');

                triggerSpy.mockRestore();
                panelSpy.mockRestore();
            });

            it('should not lock panel width when search is not projected', () => {
                const fixture = createPanelWidthComponent(BaseSelect);
                const spy = mockPanelBoundingRect(412);

                getSelectDebugElement(fixture.debugElement).nativeElement.click();
                fixture.detectChanges();

                expect(getPane().style.width).toBe('');

                spy.mockRestore();
            });

            it('should keep the captured overlayWidth stable when options change after open', async () => {
                const fixture = createPanelWidthComponent(SelectWithSearchAndPanelWidth, [], { autoDetect: false });
                const spy = mockPanelBoundingRect(412);

                getSelectDebugElement(fixture.debugElement).nativeElement.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();
                expect(getPane().style.width).toBe('412px');

                spy.mockRestore();
                const shrinkSpy = mockPanelBoundingRect(120);

                fixture.componentInstance.searchCtrl.setValue('Long');
                fixture.detectChanges();

                expect(getPane().style.width).toBe('412px');

                shrinkSpy.mockRestore();
            });
        });

        describe('multilineOptions', () => {
            function openPanel<T>(fixture: ComponentFixture<T>): HTMLElement {
                getSelectDebugElement(fixture.debugElement).nativeElement.click();
                fixture.detectChanges();

                return panelOverlayContainerElement.querySelector('.kbq-select__panel') as HTMLElement;
            }

            function getPane(): HTMLElement {
                return panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement;
            }

            function mockTriggerWidth<T>(fixture: ComponentFixture<T>): MockInstance {
                const connectionContainer = fixture.debugElement.query(By.css('.kbq-form-field__container'))
                    .nativeElement as HTMLElement;

                return vi.spyOn(connectionContainer, 'getBoundingClientRect').mockReturnValue({
                    width: 300,
                    height: 40,
                    top: 0,
                    left: 0,
                    right: 300,
                    bottom: 40,
                    x: 0,
                    y: 0,
                    toJSON: () => {}
                } as DOMRect);
            }

            async function setMultilineOptions(
                fixture: ComponentFixture<SelectWithMultilineOptions>,
                value: boolean
            ): Promise<void> {
                fixture.componentInstance.multilineOptions = value;
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();
            }

            it('should not add the panel modifier by default', () => {
                const fixture = createPanelWidthComponent(SelectWithMultilineOptions);
                const panel = openPanel(fixture);

                expect(panel.classList).not.toContain('kbq-select__panel_multiline');
            });

            it('should add the panel modifier and preserve custom classes when enabled', () => {
                const fixture = createPanelWidthComponent(SelectWithMultilineOptions);

                fixture.componentInstance.multilineOptions = true;
                fixture.detectChanges();
                const panel = openPanel(fixture);

                expect(panel.classList).toContain('kbq-select__panel_multiline');
                expect(panel.classList).toContain('custom-one');
                expect(panel.classList).toContain('custom-two');
            });

            it('should match the 300px trigger width when no explicit panel width is set', () => {
                const fixture = createPanelWidthComponent(SelectWithMultilineOptions);

                fixture.componentInstance.multilineOptions = true;
                fixture.detectChanges();
                const connectionContainer = fixture.debugElement.query(By.css('.kbq-form-field__container'))
                    .nativeElement as HTMLElement;
                const spy = vi.spyOn(connectionContainer, 'getBoundingClientRect').mockReturnValue({
                    width: 300,
                    height: 40,
                    top: 0,
                    left: 0,
                    right: 300,
                    bottom: 40,
                    x: 0,
                    y: 0,
                    toJSON: () => {}
                } as DOMRect);

                openPanel(fixture);
                spy.mockRestore();

                expect(
                    (panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement).style.width
                ).toBe('300px');
            });

            it('should preserve an explicit 344px panel width', () => {
                const fixture = createPanelWidthComponent(SelectWithMultilineOptions);

                fixture.componentInstance.multilineOptions = true;
                fixture.componentInstance.panelWidth = 344;
                fixture.detectChanges();
                openPanel(fixture);

                expect(
                    (panelOverlayContainerElement.querySelector('.cdk-overlay-pane') as HTMLElement).style.width
                ).toBe('344px');
            });

            it('should apply the trigger-width fallback when enabled while open', async () => {
                const fixture = createPanelWidthComponent(SelectWithMultilineOptions);
                const spy = mockTriggerWidth(fixture);
                const panel = openPanel(fixture);

                expect(getPane().style.width).toBe('');

                await setMultilineOptions(fixture, true);

                expect(getPane().style.width).toBe('300px');
                expect(panel.classList).toContain('kbq-select__panel_multiline');
                spy.mockRestore();
            });

            it('should remove the trigger-width fallback when disabled while open', async () => {
                const fixture = createPanelWidthComponent(SelectWithMultilineOptions);

                fixture.componentInstance.multilineOptions = true;
                fixture.detectChanges();
                const spy = mockTriggerWidth(fixture);
                const panel = openPanel(fixture);

                expect(getPane().style.width).toBe('300px');

                await setMultilineOptions(fixture, false);

                expect(getPane().style.width).toBe('');
                expect(panel.classList).not.toContain('kbq-select__panel_multiline');
                spy.mockRestore();
            });

            it('should preserve an explicit panel width across open-panel toggles', async () => {
                const fixture = createPanelWidthComponent(SelectWithMultilineOptions);

                fixture.componentInstance.panelWidth = 344;
                fixture.detectChanges();
                openPanel(fixture);

                await setMultilineOptions(fixture, true);
                expect(getPane().style.width).toBe('344px');

                await setMultilineOptions(fixture, false);
                expect(getPane().style.width).toBe('344px');
            });

            it('should ignore multiline behavior with virtual scroll', async () => {
                const fixture = createPanelWidthComponent(SelectWithMultilineOptionsAndVirtualScroll);

                await finishInit(fixture);
                const spy = mockTriggerWidth(fixture);
                const panel = openPanel(fixture);
                const select = getSelectDebugElement(fixture.debugElement).injector.get(KbqSelect);

                await vi.runOnlyPendingTimersAsync();

                expect(select.withVirtualScroll).toBe(true);
                expect(panel.classList).not.toContain('kbq-select__panel_multiline');
                expect(getPane().style.width).toBe('');
                spy.mockRestore();
            });

            it('should enable the panel modifier through KBQ_SELECT_OPTIONS', () => {
                const fixture = createPanelWidthComponent(BaseSelect, [
                    kbqSelectOptionsProvider({ multilineOptions: true })
                ]);
                const panel = openPanel(fixture);

                expect(panel.classList).toContain('kbq-select__panel_multiline');
            });
        });
    });

    describe('panelMaxHeight', () => {
        let panelOverlayContainer: OverlayContainer;
        let panelOverlayContainerElement: HTMLElement;

        function createPanelMaxHeightComponent<T>(component: Type<T>, providers: any[] = []): ComponentFixture<T> {
            TestBed.configureTestingModule({
                imports: [component],
                providers
            }).compileComponents();
            panelOverlayContainer = TestBed.inject(OverlayContainer);
            panelOverlayContainerElement = panelOverlayContainer.getContainerElement();

            const fixture = TestBed.createComponent<T>(component);

            fixture.autoDetectChanges();

            return fixture;
        }

        /**
         * Opens the panel and reads the token off it. JSDOM computes no layout, so the inline custom
         * property is the observable contract here — the height itself is asserted in Playwright.
         */
        function openAndReadToken<T>(fixture: ComponentFixture<T>): string {
            getSelectDebugElement(fixture.debugElement).nativeElement.click();
            fixture.detectChanges();

            const panel = panelOverlayContainerElement.querySelector('.kbq-select__panel') as HTMLElement;

            return panel.style.getPropertyValue('--kbq-select-panel-size-max-height');
        }

        afterEach(() => {
            panelOverlayContainer?.ngOnDestroy();
        });

        it('should set the token from the panelMaxHeight attribute', () => {
            const fixture = createPanelMaxHeightComponent(SelectWithPanelMaxHeight);

            fixture.componentInstance.panelMaxHeight = 300;
            fixture.detectChanges();

            expect(openAndReadToken(fixture)).toBe('300px');
        });

        it('should leave the token unset by default so the stylesheet default applies', () => {
            expect(openAndReadToken(createPanelMaxHeightComponent(BaseSelect))).toBe('');
        });

        it('should treat zero as an explicit height rather than as unset', () => {
            const fixture = createPanelMaxHeightComponent(SelectWithPanelMaxHeight);

            fixture.componentInstance.panelMaxHeight = 0;
            fixture.detectChanges();

            expect(openAndReadToken(fixture)).toBe('0px');
        });

        it('should clamp a negative panelMaxHeight to zero', () => {
            const fixture = createPanelMaxHeightComponent(SelectWithPanelMaxHeight);

            fixture.componentInstance.panelMaxHeight = -10;
            fixture.detectChanges();

            expect(openAndReadToken(fixture)).toBe('0px');
        });

        it('should leave the token unset when the binding is not a number', () => {
            const fixture = createPanelMaxHeightComponent(SelectWithPanelMaxHeight);

            // `numberAttribute` coerces this to NaN rather than to null.
            fixture.componentInstance.panelMaxHeight = undefined;
            fixture.detectChanges();

            expect(openAndReadToken(fixture)).toBe('');
        });

        describe('with KBQ_SELECT_OPTIONS', () => {
            it('should take the default from the provider', () => {
                const fixture = createPanelMaxHeightComponent(BaseSelect, [
                    kbqSelectOptionsProvider({ panelMaxHeight: 400 })
                ]);

                expect(openAndReadToken(fixture)).toBe('400px');
            });

            it('should let the attribute win over the provider', () => {
                const fixture = createPanelMaxHeightComponent(SelectWithPanelMaxHeight, [
                    kbqSelectOptionsProvider({ panelMaxHeight: 400 })
                ]);

                fixture.componentInstance.panelMaxHeight = 500;
                fixture.detectChanges();

                expect(openAndReadToken(fixture)).toBe('500px');
            });

            it('should honour an explicit null from the provider', () => {
                const fixture = createPanelMaxHeightComponent(BaseSelect, [
                    kbqSelectOptionsProvider({ panelMaxHeight: null })
                ]);

                expect(openAndReadToken(fixture)).toBe('');
            });
        });
    });

    describe('hasBackdrop', () => {
        let fixture: ComponentFixture<MultiSelectWithConfigurableInputs>;
        let testInstance: MultiSelectWithConfigurableInputs;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelectWithConfigurableInputs]);
            fixture = TestBed.createComponent(MultiSelectWithConfigurableInputs);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        it('should not render a backdrop by default', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).toBeNull();
        });

        it('should render a backdrop when hasBackdrop is true', async () => {
            testInstance.hasBackdrop = true;
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainerElement.querySelector('.cdk-overlay-backdrop')).not.toBeNull();
        });

        it('should apply a custom backdropClass to the backdrop element', async () => {
            testInstance.hasBackdrop = true;
            testInstance.backdropClass = 'custom-backdrop-class';
            fixture.detectChanges();

            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const backdrop = overlayContainerElement.querySelector('.cdk-overlay-backdrop') as HTMLElement;

            expect(backdrop).not.toBeNull();
            expect(backdrop.classList).toContain('custom-backdrop-class');
        });
    });

    describe('hiddenItemsText', () => {
        let fixture: ComponentFixture<MultiSelectWithConfigurableInputs>;
        let testInstance: MultiSelectWithConfigurableInputs;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelectWithConfigurableInputs]);
            fixture = TestBed.createComponent(MultiSelectWithConfigurableInputs);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        it('should format the hidden items text using the {{ number }} placeholder', () => {
            const format = testInstance.select().hiddenItemsTextFormatter();

            expect(format('+{{ number }}', 5)).toBe('+5');
            expect(format('{{ number }} more', 12)).toBe('12 more');
        });

        it('should leave the template unchanged when there is no placeholder', () => {
            expect(testInstance.select().hiddenItemsTextFormatter()('hidden', 7)).toBe('hidden');
        });
    });

    // The locale service used to write straight into `hiddenItemsText`, so switching the locale
    // silently replaced whatever the consumer had bound.
    describe('hiddenItemsText and the locale service', () => {
        let fixture: ComponentFixture<MultiSelectWithConfigurableInputs>;
        let testInstance: MultiSelectWithConfigurableInputs;
        let localeService: KbqLocaleService;

        const getHiddenText = (): string =>
            fixture.debugElement.query(By.css('.kbq-select__match-hidden-text')).nativeElement.textContent.trim();

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelectWithConfigurableInputs], [KbqLocaleServiceModule]);
            localeService = TestBed.inject(KBQ_LOCALE_SERVICE);
            fixture = TestBed.createComponent(MultiSelectWithConfigurableInputs);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        /**
         * Renders a tag, so the trigger materializes the counter. The count itself is not asserted: every
         * box measures zero under JSDOM, so how many tags "fit" is an artifact of the environment — these
         * cases are about which template the counter is rendered from.
         */
        async function selectOne(): Promise<void> {
            testInstance.control.setValue(['steak-0']);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        }

        it('should keep the consumer template across a locale switch', async () => {
            testInstance.hiddenItemsText = '{{ number }} more';
            await selectOne();

            expect(getHiddenText()).toMatch(/^\d+ more$/);

            localeService.setLocale('en-US');
            fixture.detectChanges();

            expect(getHiddenText()).toMatch(/^\d+ more$/);
        });

        it('should follow the locale while the consumer supplies no template', async () => {
            testInstance.hiddenItemsText = undefined;
            await selectOne();

            localeService.addLocale('test-locale', { select: { hiddenItemsText: 'and {{ number }}' } });
            localeService.setLocale('test-locale');
            fixture.detectChanges();

            expect(getHiddenText()).toMatch(/^and \d+$/);
        });
    });

    describe('selectAllHandler', () => {
        let fixture: ComponentFixture<MultiSelect>;
        let testInstance: MultiSelect;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelect]);
            fixture = TestBed.createComponent(MultiSelect);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        it('should invoke a custom selectAllHandler on ctrl + a instead of the default', () => {
            const handler = vi.fn();

            const select = testInstance.select();

            testInstance.selectAllHandler = handler;
            fixture.detectChanges();

            const selectElement = fixture.nativeElement.querySelector('kbq-select');

            select.open();
            fixture.detectChanges();

            const event = createKeyboardEvent('keydown', A, selectElement);

            Object.defineProperty(event, 'ctrlKey', { get: () => true });
            dispatchEvent(selectElement, event);
            fixture.detectChanges();

            expect(handler).toHaveBeenCalledTimes(1);
            expect(handler).toHaveBeenCalledWith(event, select);

            // Default handler did not run — control value stays empty.
            expect(testInstance.control.value).toBeFalsy();
        });

        it('should throw if selectAllHandler is bound to a non-function value', () => {
            (testInstance as { selectAllHandler: unknown }).selectAllHandler = 'not a function';

            expect(() => fixture.detectChanges()).toThrow('`selectAllHandler` must be a function.');
        });
    });

    describe('selectAll', () => {
        let fixture: ComponentFixture<MultiSelectWithSelectAll>;
        let testInstance: MultiSelectWithSelectAll;

        const getSelectAllRow = (): HTMLElement | null =>
            overlayContainerElement.querySelector('.kbq-select__select-all');

        const getSearchInput = (): HTMLInputElement =>
            overlayContainerElement.querySelector('.search-input') as HTMLInputElement;

        const search = async (query: string) => {
            testInstance.searchCtrl.setValue(query);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();
        };

        const openPanel = async () => {
            testInstance.select().open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();
        };

        /** Recreates the fixture so inputs that cannot change after init (`multiple`) can be set. */
        const recreate = async (setup: (instance: MultiSelectWithSelectAll) => void) => {
            fixture.destroy();
            fixture = TestBed.createComponent(MultiSelectWithSelectAll);
            testInstance = fixture.componentInstance;
            setup(testInstance);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        };

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelectWithSelectAll]);
            fixture = TestBed.createComponent(MultiSelectWithSelectAll);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        describe('rendering', () => {
            it('should render the row above the options', async () => {
                await openPanel();

                const rows = Array.from(overlayContainerElement.querySelectorAll('.kbq-option'));

                expect(rows.length).toBe(testInstance.allOptions.length + 1);
                expect(rows[0].classList).toContain('kbq-select__select-all');
                expect(rows[0].textContent!.trim()).toBe('Выбрать все');
            });

            it('should not render the row when selectAll is off', async () => {
                testInstance.selectAll = false;
                fixture.detectChanges();

                await openPanel();

                expect(getSelectAllRow()).toBeNull();
            });

            it('should not render the row in single-selection mode', async () => {
                await recreate((instance) => (instance.multiple = false));

                await openPanel();

                expect(getSelectAllRow()).toBeNull();
            });

            it('should not render the row when the search returns no results', async () => {
                await openPanel();
                await search('no such option');

                expect(getSelectAllRow()).toBeNull();
            });

            it('should lead the list the key manager navigates', async () => {
                await openPanel();

                const select = testInstance.select();

                expect(select.navigableOptions.first).toBe(select.selectAllOption());
                expect(select.navigableOptions.length).toBe(testInstance.allOptions.length + 1);
                // `options` stays the projected options only.
                expect(select.options.length).toBe(testInstance.allOptions.length);
            });

            it('should be the active item right after the panel opens', async () => {
                await openPanel();

                const select = testInstance.select();

                expect(select.keyManager.activeItemIndex).toBe(0);
                expect(select.keyManager.activeItem!.getHostElement().classList).toContain('kbq-select__select-all');
            });

            it('should become the active item when arrowing up from the first option', async () => {
                await openPanel();

                const select = testInstance.select();
                const selectElement = fixture.nativeElement.querySelector('kbq-select');

                select.keyManager.setActiveItem(select.options.first);
                fixture.detectChanges();

                dispatchKeyboardEvent(selectElement, 'keydown', UP_ARROW);
                fixture.detectChanges();

                expect(select.keyManager.activeItem!.getHostElement().classList).toContain('kbq-select__select-all');
            });

            it('should land on the row when pressing HOME', async () => {
                await openPanel();

                const select = testInstance.select();
                const selectElement = fixture.nativeElement.querySelector('kbq-select');

                select.keyManager.setActiveItem(select.options.last!);
                fixture.detectChanges();

                dispatchKeyboardEvent(selectElement, 'keydown', HOME);
                fixture.detectChanges();

                expect(select.keyManager.activeItem).toBe(select.selectAllOption());
            });

            it('should land on the true last option (not the row) when pressing END', async () => {
                await openPanel();

                const select = testInstance.select();
                const selectElement = fixture.nativeElement.querySelector('kbq-select');

                select.keyManager.setActiveItem(select.selectAllOption()!);
                fixture.detectChanges();

                dispatchKeyboardEvent(selectElement, 'keydown', END);
                fixture.detectChanges();

                expect(select.keyManager.activeItem).toBe(select.options.last);
            });

            // PAGE_UP/PAGE_DOWN pagination size is derived from real option/container heights
            // (`getHeightOfOptionsContainer`, `option.getHeight()`), which JSDOM never lays out — like this
            // file's other layout-dependent behaviour, that combination can only be verified in a real
            // browser (see e2e.playwright-spec.ts).
        });

        describe('checkbox state', () => {
            const getCheckbox = (): HTMLElement => getSelectAllRow()!.querySelector('.kbq-pseudo-checkbox')!;

            it('should be unchecked when nothing is selected', async () => {
                await openPanel();

                expect(testInstance.select().selectAllState).toBe('unchecked');
                expect(getCheckbox().classList).not.toContain('kbq-checked');
                expect(getCheckbox().classList).not.toContain('kbq-indeterminate');
            });

            it('should be indeterminate when only some options are selected', async () => {
                testInstance.control.setValue(['One']);
                fixture.detectChanges();

                await openPanel();

                expect(testInstance.select().selectAllState).toBe('indeterminate');
                expect(getCheckbox().classList).toContain('kbq-indeterminate');
            });

            it('should be checked when every option is selected', async () => {
                testInstance.control.setValue([...testInstance.allOptions]);
                fixture.detectChanges();

                await openPanel();

                expect(testInstance.select().selectAllState).toBe('checked');
                expect(getCheckbox().classList).toContain('kbq-checked');
            });

            it('should ignore disabled options', async () => {
                testInstance.disabledOptions = ['Four'];
                testInstance.control.setValue(['One', 'Two', 'Three']);
                fixture.detectChanges();

                await openPanel();

                expect(testInstance.select().selectAllState).toBe('checked');
            });

            it('should be unchecked when every option is disabled, whatever is selected', async () => {
                testInstance.disabledOptions = [...testInstance.allOptions];
                testInstance.control.setValue(['One']);
                fixture.detectChanges();

                await openPanel();

                expect(testInstance.select().selectAllState).toBe('unchecked');
                expect(testInstance.select().allOptionsSelected).toBe(false);
            });
        });

        describe('toggling', () => {
            it('should select every option on click', async () => {
                await openPanel();

                getSelectAllRow()!.click();
                fixture.detectChanges();

                expect(testInstance.control.value).toEqual(['One', 'Two', 'Three', 'Four']);
                expect(testInstance.select().selectAllState).toBe('checked');
            });

            it('should deselect every option on a second click', async () => {
                await openPanel();

                getSelectAllRow()!.click();
                fixture.detectChanges();
                getSelectAllRow()!.click();
                fixture.detectChanges();

                expect(testInstance.control.value).toEqual([]);
                expect(testInstance.select().selectAllState).toBe('unchecked');
            });

            it('should leave disabled options untouched', async () => {
                testInstance.disabledOptions = ['Two'];
                fixture.detectChanges();

                await openPanel();

                getSelectAllRow()!.click();
                fixture.detectChanges();

                expect(testInstance.control.value).toEqual(['One', 'Three', 'Four']);
            });

            it('should be a no-op when every option is disabled', async () => {
                testInstance.disabledOptions = [...testInstance.allOptions];
                fixture.detectChanges();

                await openPanel();

                getSelectAllRow()!.click();
                fixture.detectChanges();

                expect(testInstance.control.value).toBeFalsy();
            });

            it('should toggle only the search results while a query is active', async () => {
                await openPanel();
                await search('o');

                // "One", "Two" and "Four" match; "Three" does not.
                getSelectAllRow()!.click();
                fixture.detectChanges();

                expect(testInstance.control.value).toEqual(['One', 'Two', 'Four']);
                expect(testInstance.select().selectAllState).toBe('checked');
            });

            it('should keep the options filtered out by the search selected when deselecting', async () => {
                testInstance.control.setValue([...testInstance.allOptions]);
                fixture.detectChanges();

                await openPanel();
                await search('three');

                getSelectAllRow()!.click();
                fixture.detectChanges();

                expect(testInstance.control.value).toEqual(['One', 'Two', 'Four']);
            });

            it('should emit a single selectionChange for the whole batch', async () => {
                const selectionChange = vi.fn();

                testInstance.select().selectionChange.subscribe(selectionChange);

                await openPanel();

                getSelectAllRow()!.click();
                fixture.detectChanges();

                expect(selectionChange).toHaveBeenCalledTimes(1);
                expect(selectionChange.mock.calls[0][0].value).toEqual(['One', 'Two', 'Three', 'Four']);
            });

            it('should emit onSelectAll on click', async () => {
                const onSelectAll = vi.fn();

                testInstance.select().onSelectAll.subscribe(onSelectAll);

                await openPanel();

                getSelectAllRow()!.click();
                fixture.detectChanges();

                expect(onSelectAll).toHaveBeenCalledTimes(1);
                expect(onSelectAll.mock.calls[0][0].selected).toBe(true);
                expect(onSelectAll.mock.calls[0][0].options.length).toBe(testInstance.allOptions.length);

                getSelectAllRow()!.click();
                fixture.detectChanges();

                expect(onSelectAll).toHaveBeenCalledTimes(2);
                expect(onSelectAll.mock.calls[1][0].selected).toBe(false);
            });
        });

        describe('keyboard', () => {
            const pressCtrlA = () => {
                const selectElement = fixture.nativeElement.querySelector('kbq-select');
                const event = createKeyboardEvent('keydown', A, selectElement);

                Object.defineProperty(event, 'ctrlKey', { get: () => true });
                dispatchEvent(selectElement, event);
                fixture.detectChanges();
            };

            it('should toggle both ways with ctrl + a even though selectAllToggle is off', async () => {
                await openPanel();

                pressCtrlA();
                expect(testInstance.control.value).toEqual(['One', 'Two', 'Three', 'Four']);

                pressCtrlA();
                expect(testInstance.control.value).toEqual([]);
            });

            it('should emit onSelectAll on ctrl + a', async () => {
                const onSelectAll = vi.fn();

                testInstance.select().onSelectAll.subscribe(onSelectAll);

                await openPanel();
                pressCtrlA();

                expect(onSelectAll).toHaveBeenCalledTimes(1);
                expect(onSelectAll.mock.calls[0][0].selected).toBe(true);
            });

            it('should select the search text on the first ctrl + a inside a non-empty search field', async () => {
                await openPanel();
                await search('o');

                const input = getSearchInput();

                input.setSelectionRange(0, 0);

                const event = createKeyboardEvent('keydown', A, input);

                Object.defineProperty(event, 'ctrlKey', { get: () => true });
                dispatchEvent(input, event);
                fixture.detectChanges();

                expect(input.selectionEnd).toBe(input.value.length);
                expect(testInstance.control.value).toBeFalsy();
            });

            it('should toggle on enter while the row is active and focus is in the search field', async () => {
                await openPanel();

                const select = testInstance.select();

                select.keyManager.setActiveItem(select.selectAllOption()!);
                fixture.detectChanges();

                dispatchKeyboardEvent(getSearchInput(), 'keydown', ENTER);
                fixture.detectChanges();

                expect(testInstance.control.value).toEqual(['One', 'Two', 'Three', 'Four']);
            });

            it('should select a single option on enter while a regular option is active', async () => {
                await openPanel();

                const select = testInstance.select();

                select.keyManager.setActiveItem(select.options.first);
                fixture.detectChanges();

                dispatchKeyboardEvent(getSearchInput(), 'keydown', ENTER);
                fixture.detectChanges();

                expect(testInstance.control.value).toEqual(['One']);
            });
        });
    });

    describe('overlay teardown', () => {
        let fixture: ComponentFixture<MultiSelect>;
        let testInstance: MultiSelect;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelect]);
            fixture = TestBed.createComponent(MultiSelect);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        // Regression: the delayed `options.changes` subscription set up in `onAttached` used to outlive the
        // component. Destroying the select (e.g. closing a modal) disposed the overlay before the 1ms timer
        // fired, so the late callback hit `resetOverlay` on a null overlay element and threw
        // "Cannot read properties of null (reading 'style')".
        it('should not throw when destroyed before the delayed options.changes callback fires', async () => {
            testInstance.select().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            // Re-render the options so the select's `options.changes` emits and schedules the delayed callback.
            testInstance.foods = [{ value: 'ramen-0', viewValue: 'Ramen' }];
            fixture.detectChanges();

            // Destroying disposes the overlay (overlay element becomes null) before the 1ms timer runs.
            fixture.destroy();

            await expect(vi.advanceTimersByTimeAsync(1)).resolves.not.toThrow();
        });
    });

    describe('locale subscription teardown', () => {
        let fixture: ComponentFixture<MultiSelect>;
        let localeService: KbqLocaleService;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelect], [KbqLocaleServiceModule]);
            localeService = TestBed.inject(KBQ_LOCALE_SERVICE);
            fixture = TestBed.createComponent(MultiSelect);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        // Regression: `localeService.changes` is a long-lived BehaviorSubject on a root service, so
        // subscribing without a teardown kept every destroyed select alive and let `updateLocaleParams`
        // run — and `markForCheck` a dead view — on the next locale switch.
        it('should stop reacting to locale changes once destroyed', async () => {
            fixture.destroy();

            const getParams = vi.spyOn(localeService, 'getParams');

            localeService.setLocale('en-US');

            expect(getParams.mock.calls.filter(([componentName]) => componentName === 'select')).toEqual([]);
        });
    });

    describe('multiline', () => {
        let fixture: ComponentFixture<MultiSelectWithConfigurableInputs>;
        let testInstance: MultiSelectWithConfigurableInputs;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelectWithConfigurableInputs]);
            fixture = TestBed.createComponent(MultiSelectWithConfigurableInputs);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        it('should not add the multiline host class by default', () => {
            const host: HTMLElement = fixture.debugElement.query(By.css('kbq-select')).nativeElement;

            expect(host.classList).not.toContain('kbq-select_multiline');
        });

        it('should add the multiline host class when multiline is true', () => {
            testInstance.multiline = true;
            fixture.detectChanges();

            const host: HTMLElement = fixture.debugElement.query(By.css('kbq-select')).nativeElement;

            expect(host.classList).toContain('kbq-select_multiline');
        });

        it('should hide the hidden-items counter in multiline mode', async () => {
            testInstance.multiline = true;
            fixture.detectChanges();

            testInstance.control.setValue(['steak-0', 'pizza-1', 'tacos-2', 'sandwich-3']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.debugElement.query(By.css('.kbq-select__match-hidden-text'))).toBeNull();
        });

        it('should render the hidden-items counter when multiline is false', async () => {
            testInstance.multiline = false;
            fixture.detectChanges();

            testInstance.control.setValue(['steak-0', 'pizza-1', 'tacos-2', 'sandwich-3']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(fixture.debugElement.query(By.css('.kbq-select__match-hidden-text'))).not.toBeNull();
        });
    });

    describe('valueChange', () => {
        let fixture: ComponentFixture<MultiSelectWithConfigurableInputs>;
        let testInstance: MultiSelectWithConfigurableInputs;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelectWithConfigurableInputs]);
            fixture = TestBed.createComponent(MultiSelectWithConfigurableInputs);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        it('should not emit valueChange before any selection', () => {
            expect(testInstance.valueChangeListener).not.toHaveBeenCalled();
        });

        it('should emit valueChange with the new value when selecting via UI', async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            (overlayContainerElement.querySelectorAll('kbq-option')[0] as HTMLElement).click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.valueChangeListener).toHaveBeenCalledTimes(1);
            expect(testInstance.valueChangeListener).toHaveBeenCalledWith(['steak-0']);
        });

        it('should not emit valueChange when value is set programmatically through the FormControl', async () => {
            testInstance.control.setValue(['pizza-1']);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            // Programmatic writes go through writeValue() and do not call propagateChanges().
            expect(testInstance.valueChangeListener).not.toHaveBeenCalled();
        });
    });

    describe('id', () => {
        let fixture: ComponentFixture<BasicSelect>;

        beforeEach(async () => {
            configureKbqSelectTestingModule([BasicSelect]);
            fixture = TestBed.createComponent(BasicSelect);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        it('should auto-generate a unique id by default and reflect it on the host', () => {
            const select = fixture.componentInstance.select();
            const host = getSelectElement(fixture);

            expect(select.id()).toMatch(/^kbq-select-\d+$/);
            expect(host.getAttribute('id')).toBe(select.id());
        });

        it('should accept a custom id and reflect it on the host', () => {
            const customFixture = TestBed.createComponent(SelectWithCustomId);

            customFixture.componentInstance.id.set('custom-select-id');
            customFixture.detectChanges();

            expect(customFixture.componentInstance.select().id()).toBe('custom-select-id');
            expect(getSelectElement(customFixture).getAttribute('id')).toBe('custom-select-id');
        });

        it('should fall back to the auto-generated uid when id is set to a falsy value', () => {
            const customFixture = TestBed.createComponent(SelectWithCustomId);

            customFixture.detectChanges();

            const select = customFixture.componentInstance.select();
            const host = getSelectElement(customFixture);
            const original = select.id();

            expect(host.getAttribute('id')).toBe(original);

            customFixture.componentInstance.id.set('temp-id');
            customFixture.detectChanges();
            expect(select.id()).toBe('temp-id');
            expect(host.getAttribute('id')).toBe('temp-id');

            customFixture.componentInstance.id.set('');
            customFixture.detectChanges();
            expect(select.id()).toBe(original);
            expect(host.getAttribute('id')).toBe(original);
        });
    });

    describe('with scrolledToBottom', () => {
        describe('plain list', () => {
            beforeEach(() => {
                configureKbqSelectTestingModule([SelectWithScrolledToBottom]);
            });

            let fixture: ComponentFixture<SelectWithScrolledToBottom>;
            let testInstance: SelectWithScrolledToBottom;
            let optionsContainer: HTMLElement;

            function fakeDimensions(scrollHeight: number, clientHeight: number): void {
                Object.defineProperty(optionsContainer, 'scrollHeight', { configurable: true, value: scrollHeight });
                Object.defineProperty(optionsContainer, 'clientHeight', { configurable: true, value: clientHeight });
            }

            function setScroll(top: number): void {
                Object.defineProperty(optionsContainer, 'scrollTop', { configurable: true, value: top });
                dispatchFakeEvent(optionsContainer, 'scroll');
            }

            beforeEach(async () => {
                fixture = TestBed.createComponent(SelectWithScrolledToBottom);
                testInstance = fixture.componentInstance;
                fixture.detectChanges();

                testInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                optionsContainer = overlayContainerElement.querySelector('.kbq-select__content') as HTMLElement;
                fakeDimensions(1000, 200);
            });

            afterEach(() => vi.runOnlyPendingTimersAsync());

            it('emits when scrolled to the bottom', async () => {
                setScroll(800);
                await vi.advanceTimersByTimeAsync(150);

                expect(testInstance.emitCount).toBe(1);
            });

            it('does not emit while there is room left to scroll', async () => {
                setScroll(100);
                await vi.advanceTimersByTimeAsync(150);

                expect(testInstance.emitCount).toBe(0);
            });

            it('respects scrolledToBottomOffset', async () => {
                testInstance.scrolledToBottomOffset = 64;
                fixture.detectChanges();

                // 50px from the actual bottom — within the 64px threshold
                setScroll(750);
                await vi.advanceTimersByTimeAsync(150);

                expect(testInstance.emitCount).toBe(1);
            });

            it('does not emit when distance exceeds scrolledToBottomOffset', async () => {
                testInstance.scrolledToBottomOffset = 32;
                fixture.detectChanges();

                // 100px from the bottom — outside the 32px threshold
                setScroll(700);
                await vi.advanceTimersByTimeAsync(150);

                expect(testInstance.emitCount).toBe(0);
            });

            it('emits only once per crossing while staying at the bottom', async () => {
                setScroll(800);
                await vi.advanceTimersByTimeAsync(150);

                setScroll(800);
                await vi.advanceTimersByTimeAsync(150);

                expect(testInstance.emitCount).toBe(1);
            });

            it('re-emits after scrolling away from the bottom and back', async () => {
                setScroll(800);
                await vi.advanceTimersByTimeAsync(150);

                setScroll(0);
                await vi.advanceTimersByTimeAsync(150);

                setScroll(800);
                await vi.advanceTimersByTimeAsync(150);

                expect(testInstance.emitCount).toBe(2);
            });

            it('does not emit after the panel is closed', async () => {
                testInstance.select().close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                setScroll(800);
                await vi.advanceTimersByTimeAsync(150);

                expect(testInstance.emitCount).toBe(0);
            });
        });

        describe('cdk-virtual-scroll-viewport', () => {
            beforeEach(() => {
                TestBed.configureTestingModule({
                    imports: [
                        KbqFormFieldModule,
                        KbqSelectModule,
                        ScrollingModule,
                        VirtualSelectWithScrolledToBottom
                    ]
                }).compileComponents();

                inject([OverlayContainer], (oc: OverlayContainer) => {
                    overlayContainer = oc;
                    overlayContainerElement = oc.getContainerElement();
                })();
            });

            let fixture: ComponentFixture<VirtualSelectWithScrolledToBottom>;
            let testInstance: VirtualSelectWithScrolledToBottom;
            let viewportEl: HTMLElement;

            beforeEach(async () => {
                fixture = TestBed.createComponent(VirtualSelectWithScrolledToBottom);
                testInstance = fixture.componentInstance;
                await finishInit(fixture);

                testInstance.select().open();
                await finishInit(fixture);

                viewportEl = overlayContainerElement.querySelector('cdk-virtual-scroll-viewport') as HTMLElement;
            });

            afterEach(() => vi.runOnlyPendingTimersAsync());

            it('emits when the viewport reaches the bottom', async () => {
                vi.spyOn(testInstance.select().virtualScrollViewport()!, 'measureScrollOffset').mockReturnValue(0);

                dispatchFakeEvent(viewportEl, 'scroll');
                await vi.advanceTimersByTimeAsync(150);

                expect(testInstance.emitCount).toBe(1);
            });

            it('does not emit while the viewport has room to scroll', async () => {
                vi.spyOn(testInstance.select().virtualScrollViewport()!, 'measureScrollOffset').mockReturnValue(500);

                dispatchFakeEvent(viewportEl, 'scroll');
                await vi.advanceTimersByTimeAsync(150);

                expect(testInstance.emitCount).toBe(0);
            });

            it('respects scrolledToBottomOffset', async () => {
                testInstance.scrolledToBottomOffset = 64;
                fixture.detectChanges();

                vi.spyOn(testInstance.select().virtualScrollViewport()!, 'measureScrollOffset').mockReturnValue(50);

                dispatchFakeEvent(viewportEl, 'scroll');
                await vi.advanceTimersByTimeAsync(150);

                expect(testInstance.emitCount).toBe(1);
            });
        });
    });

    describe('search teardown', () => {
        beforeEach(() => {
            configureKbqSelectTestingModule([SelectWithSearch]);
        });

        // Regression: the search subscribes to its control in a microtask, so a select destroyed in the
        // same task left that subscription with no owner — and registering a teardown after the view is
        // gone throws instead of tidying up.
        it('should survive being destroyed before the deferred search subscription is created', async () => {
            const fixture = TestBed.createComponent(SelectWithSearch);

            fixture.detectChanges();

            const changes = vi.fn();
            const subscription = fixture.componentInstance.select().search()!.changes.subscribe(changes);

            fixture.destroy();

            await expect(vi.runOnlyPendingTimersAsync()).resolves.not.toThrow();

            fixture.componentInstance.searchCtrl.setValue('abc');
            await vi.runOnlyPendingTimersAsync();

            expect(changes).not.toHaveBeenCalled();

            subscription.unsubscribe();
        });
    });

    describe('aria', () => {
        const getListbox = (): HTMLElement =>
            overlayContainerElement.querySelector('.kbq-select__content') as HTMLElement;

        describe('trigger', () => {
            let fixture: ComponentFixture<BasicSelect>;
            let host: HTMLElement;
            let trigger: HTMLElement;

            beforeEach(async () => {
                configureKbqSelectTestingModule([BasicSelect]);
                fixture = TestBed.createComponent(BasicSelect);
                fixture.detectChanges();
                host = getSelectElement(fixture);
                trigger = getSelectTriggerDebugElement(fixture).nativeElement;
                await vi.runOnlyPendingTimersAsync();
            });

            afterEach(() => vi.runOnlyPendingTimersAsync());

            it('should expose the trigger as a combobox owning a listbox', () => {
                expect(host.getAttribute('role')).toBe('combobox');
                expect(host.getAttribute('aria-haspopup')).toBe('listbox');
            });

            it('should report the panel state through aria-expanded and aria-controls', async () => {
                expect(host.getAttribute('aria-expanded')).toBe('false');
                expect(host.getAttribute('aria-controls')).toBeNull();

                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(host.getAttribute('aria-expanded')).toBe('true');
                expect(host.getAttribute('aria-controls')).toBe(getListbox().id);
            });

            it('should expose the disabled state through aria-disabled', async () => {
                fixture.componentInstance.control.disable();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(host.getAttribute('aria-disabled')).toBe('true');
            });

            // The active option is not tracked from the trigger through `aria-activedescendant`: opening
            // the panel moves DOM focus onto that option, so it announces itself. An
            // `aria-activedescendant` on the trigger would be inert anyway — the attribute is only
            // honoured on the element that holds focus.
            it('should move focus onto the option the key manager is on', async () => {
                trigger.click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                const select = fixture.componentInstance.select();

                select.keyManager.setActiveItem(1);
                fixture.detectChanges();

                expect(document.activeElement).toBe(select.options.toArray()[1].getHostElement());
                expect(host.getAttribute('aria-activedescendant')).toBeNull();
            });
        });

        describe('panel', () => {
            it('should render the option container as a listbox', async () => {
                configureKbqSelectTestingModule([BasicSelect]);

                const fixture = TestBed.createComponent(BasicSelect);

                fixture.detectChanges();
                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const listbox = getListbox();

                expect(listbox.getAttribute('role')).toBe('listbox');
                expect(listbox.getAttribute('aria-multiselectable')).toBe('false');
                expect(listbox.id).toBeTruthy();

                await vi.runOnlyPendingTimersAsync();
            });

            it('should mark the listbox of a multiple select as multiselectable', async () => {
                configureKbqSelectTestingModule([MultiSelect]);

                const fixture = TestBed.createComponent(MultiSelect);

                fixture.detectChanges();
                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(getListbox().getAttribute('aria-multiselectable')).toBe('true');

                await vi.runOnlyPendingTimersAsync();
            });

            it('should expose every option with its role and disabled state', async () => {
                configureKbqSelectTestingModule([BasicSelect]);

                const fixture = TestBed.createComponent(BasicSelect);

                fixture.detectChanges();
                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                expect(Array.from(options, (option) => option.getAttribute('role'))).toEqual(
                    new Array(options.length).fill('option')
                );
                expect(options[0].getAttribute('aria-selected')).toBe('false');
                // `Tacos` is the disabled entry of the fixture.
                expect(options[2].getAttribute('aria-disabled')).toBe('true');

                await vi.runOnlyPendingTimersAsync();
            });

            it('should follow the selected state of an option', async () => {
                configureKbqSelectTestingModule([MultiSelect]);

                const fixture = TestBed.createComponent(MultiSelect);

                fixture.detectChanges();
                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

                expect(options[0].getAttribute('aria-selected')).toBe('false');

                options[0].click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(options[0].getAttribute('aria-selected')).toBe('true');

                await vi.runOnlyPendingTimersAsync();
            });

            // A `checkbox` is not a valid child of a `listbox`, so the row stays an option and carries its
            // tri-state on `aria-checked`.
            it('should keep the select-all row a listbox option with a tri-state aria-checked', async () => {
                configureKbqSelectTestingModule([MultiSelectWithSelectAll]);

                const fixture = TestBed.createComponent(MultiSelectWithSelectAll);

                fixture.detectChanges();
                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(1);
                fixture.detectChanges();

                const selectAll = overlayContainerElement.querySelector('.kbq-select__select-all') as HTMLElement;

                expect(selectAll.getAttribute('role')).toBe('option');
                expect(selectAll.getAttribute('aria-checked')).toBe('false');

                (overlayContainerElement.querySelectorAll('kbq-option')[1] as HTMLElement).click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(selectAll.getAttribute('aria-checked')).toBe('mixed');

                await vi.runOnlyPendingTimersAsync();
            });

            it('should hide the decorative pseudo-checkbox from assistive technology', async () => {
                configureKbqSelectTestingModule([MultiSelect]);

                const fixture = TestBed.createComponent(MultiSelect);

                fixture.detectChanges();
                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const checkbox = overlayContainerElement.querySelector('kbq-pseudo-checkbox') as HTMLElement;

                expect(checkbox.getAttribute('aria-hidden')).toBe('true');

                await vi.runOnlyPendingTimersAsync();
            });
        });

        describe('accessible name', () => {
            it('should name the select with the form-field label', async () => {
                configureKbqSelectTestingModule([SelectWithLabel]);

                const fixture = TestBed.createComponent(SelectWithLabel);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const host = getSelectElement(fixture);
                const caption: HTMLElement = fixture.debugElement.query(By.css('.kbq-form-field__label')).nativeElement;

                expect(caption.tagName).toBe('SPAN');
                expect(caption.id).toBeTruthy();
                // A `kbq-select` is not labelable, so the caption is not a `<label>`; the name is carried
                // by `aria-labelledby` instead.
                expect(caption.getAttribute('for')).toBeNull();
                expect(host.getAttribute('aria-labelledby')).toBe(caption.id);
                expect(host.getAttribute('id')).toBe(fixture.componentInstance.select().id());

                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(getListbox().getAttribute('aria-labelledby')).toBe(caption.id);
                expect(getListbox().getAttribute('aria-label')).toBeNull();

                await vi.runOnlyPendingTimersAsync();
            });

            it('should focus the select when clicking its form-field caption', async () => {
                configureKbqSelectTestingModule([SelectWithLabel]);

                const fixture = TestBed.createComponent(SelectWithLabel);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const host = getSelectElement(fixture);
                const caption: HTMLElement = fixture.debugElement.query(By.css('.kbq-form-field__label')).nativeElement;
                const focusVia = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');

                caption.click();

                expect(focusVia).toHaveBeenCalledWith(host, expect.any(String));
            });

            it('should accept an explicit aria-labelledby on the host and listbox and drop the fallback aria-label', async () => {
                configureKbqSelectTestingModule([SelectWithAriaName]);

                const fixture = TestBed.createComponent(SelectWithAriaName);

                fixture.componentInstance.ariaLabelledby.set('external-select-label');
                fixture.detectChanges();
                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                const host = getSelectElement(fixture);

                expect(host.getAttribute('aria-labelledby')).toBe('external-select-label');
                expect(host.getAttribute('aria-label')).toBeNull();
                expect(getListbox().getAttribute('aria-labelledby')).toBe('external-select-label');
                expect(getListbox().getAttribute('aria-label')).toBeNull();

                await vi.runOnlyPendingTimersAsync();
            });

            it('should prefer an explicit aria-labelledby over the form-field label', async () => {
                configureKbqSelectTestingModule([SelectWithAriaName]);

                const fixture = TestBed.createComponent(SelectWithAriaName);

                fixture.componentInstance.label.set('Name');
                fixture.componentInstance.ariaLabelledby.set('external-select-label');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const host = getSelectElement(fixture);

                expect(host.getAttribute('aria-labelledby')).toBe('external-select-label');
                expect(host.getAttribute('aria-label')).toBeNull();
            });

            it('should not fall back to the form-field label when aria-labelledby is set to an empty string', async () => {
                configureKbqSelectTestingModule([SelectWithAriaName]);

                const fixture = TestBed.createComponent(SelectWithAriaName);

                fixture.componentInstance.label.set('Name');
                fixture.componentInstance.ariaLabelledby.set('');
                fixture.componentInstance.ariaLabel.set('Custom name');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const host = getSelectElement(fixture);

                expect(host.getAttribute('aria-labelledby')).toBeNull();
                expect(host.getAttribute('aria-label')).toBe('Custom name');
            });

            it('should fall back to the form-field label when aria-labelledby is undefined', async () => {
                configureKbqSelectTestingModule([SelectWithAriaName]);

                const fixture = TestBed.createComponent(SelectWithAriaName);

                fixture.componentInstance.label.set('Name');
                fixture.componentInstance.ariaLabelledby.set(undefined);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const host = getSelectElement(fixture);
                const caption: HTMLElement = fixture.debugElement.query(By.css('.kbq-form-field__label')).nativeElement;

                expect(host.getAttribute('aria-labelledby')).toBe(caption.id);
                expect(host.getAttribute('aria-label')).toBeNull();

                fixture.componentInstance.ariaLabelledby.set('external-select-label');
                fixture.detectChanges();

                expect(host.getAttribute('aria-labelledby')).toBe('external-select-label');
                expect(host.getAttribute('aria-label')).toBeNull();

                fixture.componentInstance.ariaLabelledby.set(null);
                fixture.detectChanges();

                expect(host.getAttribute('aria-labelledby')).toBe(caption.id);
                expect(host.getAttribute('aria-label')).toBeNull();
            });

            it('should treat whitespace aria-labelledby as an opt-out and trim a real id', async () => {
                configureKbqSelectTestingModule([SelectWithAriaName]);

                const fixture = TestBed.createComponent(SelectWithAriaName);

                fixture.componentInstance.label.set('Name');
                fixture.componentInstance.ariaLabelledby.set('   ');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const host = getSelectElement(fixture);

                expect(host.getAttribute('aria-labelledby')).toBeNull();
                expect(host.getAttribute('aria-label')).toBe('Country');

                fixture.componentInstance.ariaLabelledby.set('  external-select-label  ');
                fixture.detectChanges();

                expect(host.getAttribute('aria-labelledby')).toBe('external-select-label');
                expect(host.getAttribute('aria-label')).toBeNull();
            });

            it('should ignore a whitespace aria-label and trim the placeholder fallback', async () => {
                configureKbqSelectTestingModule([SelectWithAriaName]);

                const fixture = TestBed.createComponent(SelectWithAriaName);

                fixture.componentInstance.ariaLabel.set('   ');
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const host = getSelectElement(fixture);

                expect(host.getAttribute('aria-labelledby')).toBeNull();
                expect(host.getAttribute('aria-label')).toBe('Country');

                fixture.componentInstance.ariaLabel.set('  Custom name  ');
                fixture.detectChanges();

                expect(host.getAttribute('aria-label')).toBe('Custom name');

                fixture.componentInstance.ariaLabel.set('   ');
                fixture.componentInstance.placeholder.set('   ');
                fixture.detectChanges();

                expect(host.getAttribute('aria-label')).toBeNull();
                expect(host.getAttribute('aria-labelledby')).toBeNull();
            });

            it('should let a subclass override of ariaLabelledby name the host and drop the aria-label fallback', async () => {
                configureKbqSelectTestingModule([SelectLabelledbyOverrideHost]);

                const fixture = TestBed.createComponent(SelectLabelledbyOverrideHost);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const host: HTMLElement = fixture.nativeElement.querySelector('select-labelledby-override');
                const listbox: HTMLElement = fixture.nativeElement.querySelector('.labelledby-override-listbox');

                expect(host.getAttribute('aria-labelledby')).toBe('heading-id');
                expect(host.getAttribute('aria-label')).toBeNull();
                expect(listbox.getAttribute('aria-labelledby')).toBe('heading-id');
                expect(listbox.getAttribute('aria-label')).toBeNull();

                fixture.componentInstance.select().headingId.set(null);
                fixture.componentInstance.label.set('Name');
                fixture.componentInstance.ariaLabel.set('Custom name');
                fixture.detectChanges();

                expect(host.getAttribute('aria-labelledby')).toBeNull();
                expect(host.getAttribute('aria-label')).toBe('Custom name');
                expect(listbox.getAttribute('aria-labelledby')).toBeNull();
                expect(listbox.getAttribute('aria-label')).toBe('Custom name');
            });

            it('should follow a form-field label added and removed after the first render', async () => {
                configureKbqSelectTestingModule([SelectWithAriaName]);

                const fixture = TestBed.createComponent(SelectWithAriaName);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const host = getSelectElement(fixture);

                expect(host.getAttribute('aria-labelledby')).toBeNull();
                expect(host.getAttribute('aria-label')).toBe('Country');

                fixture.componentInstance.label.set('Name');
                fixture.detectChanges();

                const caption: HTMLElement = fixture.debugElement.query(By.css('.kbq-form-field__label')).nativeElement;

                expect(host.getAttribute('aria-labelledby')).toBe(caption.id);
                expect(host.getAttribute('aria-label')).toBeNull();

                fixture.componentInstance.label.set(null);
                fixture.detectChanges();

                expect(host.getAttribute('aria-labelledby')).toBeNull();
                expect(host.getAttribute('aria-label')).toBe('Country');
            });

            it('should fall back to an explicit aria-label without a form-field label', async () => {
                configureKbqSelectTestingModule([SelectWithAriaLabel]);

                const fixture = TestBed.createComponent(SelectWithAriaLabel);

                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const host = getSelectElement(fixture);

                expect(host.getAttribute('aria-labelledby')).toBeNull();
                expect(host.getAttribute('aria-label')).toBe('Pick a food');
            });

            // A `combobox` takes its name from the author, never from its contents, so the placeholder
            // rendered inside the trigger names nothing on its own.
            it('should fall back to the placeholder when nothing else names the select', async () => {
                configureKbqSelectTestingModule([SelectWithPlaceholderOnly]);

                const fixture = TestBed.createComponent(SelectWithPlaceholderOnly);

                fixture.detectChanges();
                fixture.componentInstance.select().open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(getSelectElement(fixture).getAttribute('aria-label')).toBe('Country');
                expect(getListbox().getAttribute('aria-label')).toBe('Country');

                await vi.runOnlyPendingTimersAsync();
            });

            // The label already names the select through `aria-labelledby`, which wins over `aria-label`.
            it('should not fall back to the placeholder next to a form-field label', async () => {
                configureKbqSelectTestingModule([SelectWithLabel]);

                const fixture = TestBed.createComponent(SelectWithLabel);

                fixture.detectChanges();
                fixture.componentInstance.placeholder = 'Pick one';
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(getSelectElement(fixture).getAttribute('aria-label')).toBeNull();
            });
        });

        describe('axe', () => {
            // axe-core runs its checks on timers.
            beforeEach(() => {
                vi.useRealTimers();
            });

            describe('named by a form-field label', () => {
                let fixture: ComponentFixture<SelectWithLabel>;

                beforeEach(() => {
                    configureKbqSelectTestingModule([SelectWithLabel]);
                    fixture = TestBed.createComponent(SelectWithLabel);
                    fixture.detectChanges();
                });

                it('should have no violations while closed', async () => {
                    await expect(fixture.nativeElement).toHaveNoViolations();
                });

                it('should have no violations while the panel is open', async () => {
                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    await expect(overlayContainerElement).toHaveNoViolations();
                }, 15_000);
            });

            describe('with selectAll', () => {
                it('should have no violations while the panel is open', async () => {
                    configureKbqSelectTestingModule([MultiSelectWithSelectAll]);

                    const fixture = TestBed.createComponent(MultiSelectWithSelectAll);

                    fixture.detectChanges();
                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    await expect(overlayContainerElement).toHaveNoViolations();
                }, 15_000);
            });

            describe('named by an external aria-labelledby', () => {
                let fixture: ComponentFixture<SelectWithAriaName>;

                beforeEach(() => {
                    configureKbqSelectTestingModule([SelectWithAriaName]);
                    fixture = TestBed.createComponent(SelectWithAriaName);
                    fixture.componentInstance.ariaLabelledby.set('external-select-label');
                    fixture.detectChanges();
                });

                it('should have no violations while closed', async () => {
                    await expect(fixture.nativeElement).toHaveNoViolations();
                });

                it('should have no violations while the panel is open', async () => {
                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    await expect(overlayContainerElement).toHaveNoViolations();
                });
            });

            describe('named by an aria-label', () => {
                let fixture: ComponentFixture<SelectWithAriaLabel>;

                beforeEach(() => {
                    configureKbqSelectTestingModule([SelectWithAriaLabel]);
                    fixture = TestBed.createComponent(SelectWithAriaLabel);
                    fixture.detectChanges();
                });

                it('should have no violations while closed', async () => {
                    await expect(fixture.nativeElement).toHaveNoViolations();
                });

                it('should have no violations while the panel is open', async () => {
                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    await expect(overlayContainerElement).toHaveNoViolations();
                });
            });

            // The plain `<kbq-form-field><kbq-select placeholder="…">` — no label, no `aria-label`. Both
            // the trigger (`combobox`) and the option list (`listbox`) are required to have a name.
            describe('named by its placeholder', () => {
                let fixture: ComponentFixture<SelectWithPlaceholderOnly>;

                beforeEach(() => {
                    configureKbqSelectTestingModule([SelectWithPlaceholderOnly]);
                    fixture = TestBed.createComponent(SelectWithPlaceholderOnly);
                    fixture.detectChanges();
                });

                it('should have no violations while closed', async () => {
                    await expect(fixture.nativeElement).toHaveNoViolations();
                });

                it('should have no violations while the panel is open', async () => {
                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    await expect(overlayContainerElement).toHaveNoViolations();
                });
            });

            // The option list is the projection target for the loading, error and empty states as well,
            // and a `listbox` owning no options at all is a malformed one unless it reports that it is
            // still being filled in.
            describe('showing something other than options', () => {
                const openWith = async (state: SelectWithStates['state']) => {
                    const fixture = TestBed.createComponent(SelectWithStates);

                    fixture.componentInstance.state = state;
                    fixture.detectChanges();
                    // Not `open()`: it waits before showing a panel with no options, and the panel itself
                    // is what is under test here.
                    fixture.componentInstance.select().openPanel();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();
                };

                beforeEach(() => {
                    configureKbqSelectTestingModule([SelectWithStates]);
                });

                it('should have no violations while loading', async () => {
                    await openWith('loading');

                    await expect(overlayContainerElement).toHaveNoViolations();
                });

                it('should have no violations while showing an error', async () => {
                    await openWith('error');

                    await expect(overlayContainerElement).toHaveNoViolations();
                });

                it('should have no violations while showing the empty state', async () => {
                    await openWith('no-options');

                    await expect(overlayContainerElement).toHaveNoViolations();
                });
            });

            // The search field keeps the caret and points at the option the arrow keys highlight.
            describe('with a search field', () => {
                it('should reference the overlay listbox when the select is declared inside a shadow root', async () => {
                    TestBed.overrideComponent(SelectWithSearch, {
                        set: { encapsulation: ViewEncapsulation.ShadowDom }
                    });
                    configureKbqSelectTestingModule([SelectWithSearch]);
                    const fixture = TestBed.createComponent(SelectWithSearch);

                    fixture.detectChanges();
                    expect(fixture.nativeElement.shadowRoot.querySelector('kbq-select')).toBeTruthy();
                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    const input = overlayContainerElement.querySelector('input')!;
                    const listbox = overlayContainerElement.querySelector('[role="listbox"]')!;

                    expect(input.getAttribute('role')).toBe('combobox');
                    expect(input.getRootNode()).toBe(listbox.getRootNode());
                    expect(document.getElementById(input.getAttribute('aria-controls')!)).toBe(listbox);
                    await expect(overlayContainerElement).toHaveNoViolations();
                }, 15_000);

                it('should have no violations while an option is highlighted', async () => {
                    configureKbqSelectTestingModule([SelectWithSearch]);

                    const fixture = TestBed.createComponent(SelectWithSearch);

                    fixture.detectChanges();
                    fixture.componentInstance.select().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    const input = overlayContainerElement.querySelector('input')!;

                    dispatchKeyboardEvent(input, 'keydown', DOWN_ARROW);
                    fixture.detectChanges();

                    expect(input.getAttribute('aria-activedescendant')).toBeTruthy();
                    await expect(overlayContainerElement).toHaveNoViolations();
                }, 15_000);
            });
        });
    });

    describe('removing a selected value from the trigger', () => {
        let fixture: ComponentFixture<MultiSelectWithDefaultTags>;
        let testInstance: MultiSelectWithDefaultTags;
        let trigger: HTMLElement;

        const getRemoveControls = (): HTMLElement[] =>
            Array.from(trigger.querySelectorAll<HTMLElement>('.kbq-tag-remove'));

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelectWithDefaultTags]);
            fixture = TestBed.createComponent(MultiSelectWithDefaultTags);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            trigger = getSelectTriggerDebugElement(fixture).nativeElement;

            testInstance.control.setValue(['steak-0', 'pizza-1']);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        });

        afterEach(() => vi.runOnlyPendingTimersAsync());

        it('should give every remove control a name and a tab stop', () => {
            const controls = getRemoveControls();
            const icon = controls[0].querySelector('i');

            expect(controls.length).toBe(2);
            expect(controls[0].tagName).toBe('BUTTON');
            expect(controls[0].getAttribute('type')).toBe('button');
            expect(controls[0].hasAttribute('role')).toBe(false);
            expect(controls[0].hasAttribute('aria-hidden')).toBe(false);
            expect(icon?.getAttribute('aria-hidden')).toBe('true');
            expect(controls[0].getAttribute('tabindex')).toBe('0');
            expect(controls[0].getAttribute('aria-label')).toBe(
                `${ruRULocaleData.a11y.remove} ${testInstance.foods[0].viewValue}`
            );
        });

        it('should deselect the value on click', async () => {
            getRemoveControls()[0].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual(['pizza-1']);
        });

        // A native button activates itself. The key must not synthesize a second click, and it must
        // not reach the trigger, which opens the panel on Enter and Space.
        it('should leave Enter and Space to the native button', async () => {
            const control = getRemoveControls()[0];
            const ancestorKeydowns: Event[] = [];

            trigger.addEventListener('keydown', (event) => ancestorKeydowns.push(event));

            const enter = dispatchKeyboardEvent(control, 'keydown', ENTER, undefined, 'Enter');

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(enter.defaultPrevented).toBe(false);
            expect(ancestorKeydowns).toEqual([]);
            expect(testInstance.control.value).toEqual(['steak-0', 'pizza-1']);
            expect(testInstance.select().panelOpen).toBe(false);

            control.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const remaining = getRemoveControls()[0];
            const space = dispatchKeyboardEvent(remaining, 'keydown', SPACE, undefined, ' ');

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(space.defaultPrevented).toBe(false);
            expect(testInstance.control.value).toEqual(['pizza-1']);
            expect(testInstance.select().panelOpen).toBe(false);
        });

        it('should move focus to the next remove control', async () => {
            const [first] = getRemoveControls();

            first.focus();
            first.click();
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            const [next] = getRemoveControls();

            expect(next).toBeTruthy();
            expect(document.activeElement).toBe(next);
        });

        it('should not pull focus back when selectionChange moves it elsewhere', async () => {
            const outside = document.createElement('input');

            document.body.append(outside);

            const subscription = testInstance.select().selectionChange.subscribe(() => outside.focus());
            const [first] = getRemoveControls();

            first.focus();
            first.click();
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            expect(document.activeElement).toBe(outside);

            subscription.unsubscribe();
            outside.remove();
        });

        it('should keep focus on the select when a value is removed with the panel open', async () => {
            const select = testInstance.select();

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const [first] = getRemoveControls();
            const host = fixture.nativeElement.querySelector('kbq-select');

            first.focus();
            first.click();
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            expect(select.panelOpen).toBe(true);
            expect(document.activeElement).toBe(host);
        });

        it('should not open the panel while removing a value', async () => {
            getRemoveControls()[0].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.select().panelOpen).toBe(false);
        });
    });

    describe('removing a selected value while the panel shows a search field', () => {
        it('should return focus to the search field', async () => {
            configureKbqSelectTestingModule([MultipleSelectWithSearch]);

            const fixture = TestBed.createComponent(MultipleSelectWithSearch);

            fixture.detectChanges();

            const select = fixture.componentInstance.select();

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options = select.options.toArray();

            options[0].select();
            options[1].select();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const trigger = getSelectTriggerDebugElement(fixture).nativeElement as HTMLElement;
            const removes = Array.from(trigger.querySelectorAll<HTMLElement>('.kbq-tag-remove'));
            const searchInput = fixture.debugElement.query(By.css('.search-input')).nativeElement as HTMLElement;

            expect(removes).toHaveLength(2);

            removes[0].focus();
            removes[0].click();
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            expect(select.panelOpen).toBe(true);
            expect(document.activeElement).toBe(searchInput);
            // FocusMonitor marks the monitored form field, not the input inside it.
            const searchField = searchInput.closest('kbq-form-field');

            expect(searchField?.classList.contains('cdk-program-focused')).toBe(true);
        });
    });

    describe('removing a value when a neighbouring tag has no remove button', () => {
        it('should move focus to the next remove button, not skip it', async () => {
            configureKbqSelectTestingModule([MultiSelectWithPartialRemove]);

            const fixture = TestBed.createComponent(MultiSelectWithPartialRemove);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const trigger = getSelectTriggerDebugElement(fixture).nativeElement as HTMLElement;
            const removes = () => Array.from(trigger.querySelectorAll<HTMLElement>('.kbq-tag-remove'));
            const tagText = (button: HTMLElement) => button.closest('kbq-tag')?.textContent ?? '';

            expect(removes()).toHaveLength(3);
            expect(tagText(removes()[0])).toContain('Pizza');

            removes()[0].focus();
            removes()[0].click();
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            expect(fixture.componentInstance.control.value).toEqual(['steak-0', 'tacos-2', 'nachos-3']);
            expect(document.activeElement).toBe(removes()[0]);
            expect(tagText(removes()[0])).toContain('Tacos');
        });
    });

    describe('colour of the tags', () => {
        it('should follow the error state changed outside the select', async () => {
            configureKbqSelectTestingModule([MultiSelectWithDefaultTags]);

            const fixture = TestBed.createComponent(MultiSelectWithDefaultTags);
            const { control } = fixture.componentInstance;

            control.setValue(['steak-0', 'pizza-1']);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const tags = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('kbq-tag'));

            control.setErrors({ required: true });
            control.markAsTouched();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(tags().length).toBe(2);
            tags().forEach((tag) => expect(tag.classList).toContain(`kbq-${KbqComponentColors.Error}`));

            control.markAsUntouched();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            tags().forEach((tag) => expect(tag.classList).toContain(`kbq-${KbqComponentColors.ContrastFade}`));
        });
    });

    // The trigger renders every selected value and clips the overflow with `overflow: hidden`, so a tag
    // the "+N" counter stands for is still in the DOM. Leaving its remove control in the tab order sends
    // focus to something the user cannot see, and scrolls the clipped row to reveal it.
    describe('remove controls of the tags the trigger clips away', () => {
        let fixture: ComponentFixture<MultiSelectWithDefaultTags>;
        let testInstance: MultiSelectWithDefaultTags;
        let trigger: HTMLElement;
        let measure: MockInstance;

        const getTabIndexes = (): (string | null)[] =>
            Array.from(trigger.querySelectorAll<HTMLElement>('.kbq-tag-remove'), (control) =>
                control.getAttribute('tabindex')
            );

        const selectAllThree = async () => {
            testInstance.control.setValue(['steak-0', 'pizza-1', 'tacos-2']);
            fixture.detectChanges();
            // The measurement runs behind `debounceTime(0)`.
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();
        };

        beforeEach(async () => {
            // Every box measures zero under JSDOM, so the trigger geometry has to be dictated: two of the
            // three tags fit on the single line the trigger has room for.
            measure = vi.spyOn(KbqSelectHiddenItemsMeasurer.prototype, 'measure').mockReturnValue({
                totalItemsWidth: 300,
                totalVisibleItemsWidth: 200,
                visibleItems: 2
            });

            configureKbqSelectTestingModule([MultiSelectWithDefaultTags]);
            fixture = TestBed.createComponent(MultiSelectWithDefaultTags);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            trigger = getSelectTriggerDebugElement(fixture).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        afterEach(async () => {
            measure.mockRestore();
            await vi.runOnlyPendingTimersAsync();
        });

        it('should leave the tab order to the tags that fit', async () => {
            await selectAllThree();

            expect(testInstance.select().hiddenItems()).toBe(1);
            expect(getTabIndexes()).toEqual(['0', '0', '-1']);
        });

        // A laid-out trigger always keeps at least one tag on its first line, so a measurement of zero
        // means there was no layout to measure — a detached or hidden trigger. Every control then stays
        // reachable rather than none of them.
        it('should keep every tab stop when the trigger cannot be measured', async () => {
            measure.mockReturnValue({ totalItemsWidth: 0, totalVisibleItemsWidth: 0, visibleItems: 0 });

            await selectAllThree();

            expect(getTabIndexes()).toEqual(['0', '0', '0']);
        });
    });

    describe('loading, error and empty states', () => {
        let fixture: ComponentFixture<SelectWithStates>;
        let testInstance: SelectWithStates;

        const open = async () => {
            testInstance.select().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        beforeEach(async () => {
            configureKbqSelectTestingModule([SelectWithStates]);
            fixture = TestBed.createComponent(SelectWithStates);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        afterEach(() => vi.runOnlyPendingTimersAsync());

        it('should render the loading state instead of options', async () => {
            testInstance.state = 'loading';
            fixture.detectChanges();
            // Without options the panel waits before opening, so the placeholder is not flashed.
            testInstance.select().open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(delayBeforeDisplayingResultWithoutOptions);
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-select-loading')).not.toBeNull();
            expect(overlayContainerElement.querySelectorAll('kbq-option').length).toBe(0);

            await vi.runOnlyPendingTimersAsync();
        });

        it('should render the error state with its text', async () => {
            testInstance.state = 'error';
            fixture.detectChanges();
            testInstance.select().open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(delayBeforeDisplayingResultWithoutOptions);
            fixture.detectChanges();

            const error = overlayContainerElement.querySelector('.kbq-select-error') as HTMLElement;

            expect(error).not.toBeNull();
            expect(error.classList).toContain('kbq-select-error_default');
            expect(error.querySelector('.kbq-select-error__text')!.textContent).toContain('Could not load the list');

            await vi.runOnlyPendingTimersAsync();
        });

        it('should render the empty state', async () => {
            testInstance.state = 'no-options';
            fixture.detectChanges();
            testInstance.select().open();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(delayBeforeDisplayingResultWithoutOptions);
            fixture.detectChanges();

            expect(overlayContainerElement.querySelector('.kbq-select-no-options')!.textContent).toContain(
                'Nothing to choose from'
            );

            await vi.runOnlyPendingTimersAsync();
        });

        // A `listbox` is required to own `option` children, and this container is the projection target
        // for the states too — `aria-busy` is what tells assistive technology it is still filling up
        // rather than holding a list of options with nothing in it.
        it('should mark the option list busy while it holds no options', async () => {
            testInstance.state = 'loading';
            fixture.detectChanges();
            testInstance.select().openPanel();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const listbox = overlayContainerElement.querySelector('.kbq-select__content') as HTMLElement;

            expect(listbox.getAttribute('role')).toBe('listbox');
            expect(listbox.getAttribute('aria-busy')).toBe('true');

            await vi.runOnlyPendingTimersAsync();
        });

        it('should drop aria-busy once the options render', async () => {
            await open();

            const listbox = overlayContainerElement.querySelector('.kbq-select__content') as HTMLElement;

            expect(listbox.getAttribute('aria-busy')).toBeNull();

            await vi.runOnlyPendingTimersAsync();
        });

        it('should render the empty search result once the search matches nothing', async () => {
            await open();

            expect(testInstance.select().isEmptySearchResult).toBe(false);

            testInstance.foods = [];
            testInstance.searchControl.setValue('zzz');
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(testInstance.select().isEmptySearchResult).toBe(true);
            expect(overlayContainerElement.textContent).toContain('Nothing found');

            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('overlay teardown across panel sessions', () => {
        let fixture: ComponentFixture<MultiSelect>;
        let testInstance: MultiSelect;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelect]);
            fixture = TestBed.createComponent(MultiSelect);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        afterEach(() => vi.runOnlyPendingTimersAsync());

        // Regression: `onAttached` runs on every open, so an `options.changes` subscription without a
        // per-session teardown accumulated one extra listener per open/close cycle.
        it('should not stack the options.changes subscription across open/close cycles', async () => {
            const select = testInstance.select();

            for (let cycle = 0; cycle < 3; cycle++) {
                select.open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                select.close();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
            }

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const setOverlayPosition = vi.spyOn(select as any, 'setOverlayPosition');

            testInstance.foods = [{ value: 'ramen-0', viewValue: 'Ramen' }];
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(1);

            expect(setOverlayPosition).toHaveBeenCalledTimes(1);

            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('shift-range selection without an anchor', () => {
        let fixture: ComponentFixture<MultiSelect>;
        let testInstance: MultiSelect;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelect]);
            fixture = TestBed.createComponent(MultiSelect);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        afterEach(() => vi.runOnlyPendingTimersAsync());

        // Regression: `clear()` resets the active item to -1, and the range walk then resolved
        // `slice(-1, …)` to an empty range, so the shift-click selected nothing at all.
        it('should toggle the clicked option after the active item was reset', async () => {
            const select = testInstance.select();

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            select.clear();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual(['tacos-2']);

            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('sorting values that have no rendered option', () => {
        let fixture: ComponentFixture<MultiSelectWithNumericValues>;
        let testInstance: MultiSelectWithNumericValues;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelectWithNumericValues]);
            fixture = TestBed.createComponent(MultiSelectWithNumericValues);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            trigger = getSelectTriggerDebugElement(fixture).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        afterEach(() => vi.runOnlyPendingTimersAsync());

        // The removed default comparator was `a.value - b.value`, which happens to be meaningful for
        // numbers — and would sort this panel the other way round.
        it('should sort numeric values by panel order, not by their magnitude', async () => {
            testInstance.select().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const options: NodeListOf<HTMLElement> = overlayContainerElement.querySelectorAll('kbq-option');

            options[2].click();
            options[0].click();
            options[1].click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(testInstance.control.value).toEqual([30, 20, 10]);
            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (tag) => tag.textContent!.trim())).toEqual([
                '30',
                '20',
                '10'
            ]);

            await vi.runOnlyPendingTimersAsync();
        });
    });

    describe('with triggerValuesLimit in rtl', () => {
        let fixture: ComponentFixture<MultiSelectWithTriggerValuesLimit>;
        let testInstance: MultiSelectWithTriggerValuesLimit;
        let trigger: HTMLElement;

        beforeEach(async () => {
            configureKbqSelectTestingModule([MultiSelectWithTriggerValuesLimit]);
            fixture = TestBed.createComponent(MultiSelectWithTriggerValuesLimit);
            testInstance = fixture.componentInstance;
            fixture.detectChanges();
            trigger = getSelectTriggerDebugElement(fixture).nativeElement;
            await vi.runOnlyPendingTimersAsync();
        });

        afterEach(() => vi.runOnlyPendingTimersAsync());

        // The trigger reverses before it truncates, so rtl keeps the tail of the panel order.
        it('should keep the last values of the panel order', async () => {
            dir.value = 'rtl';
            testInstance.triggerValuesLimit = 2;
            fixture.detectChanges();

            testInstance.control.setValue(['steak-0', 'pizza-1', 'tacos-2']);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            await vi.runOnlyPendingTimersAsync();

            expect(Array.from(trigger.querySelectorAll('kbq-tag'), (tag) => tag.textContent!.trim())).toEqual([
                'Tacos',
                'Pizza'
            ]);
        });
    });

    // `KbqSelect` is exported standalone, so `imports: [KbqSelect, KbqOption]` is a legitimate way to consume
    // it. Nothing in the select's own `imports` provides `KBQ_SELECT_SCROLL_STRATEGY` — only `KbqSelectModule`
    // does — so the token has to carry its own default.
    describe('without KbqSelectModule', () => {
        it('should render when imported as a bare standalone component', () => {
            TestBed.configureTestingModule({ imports: [StandaloneSelect] });

            const fixture = TestBed.createComponent(StandaloneSelect);

            fixture.detectChanges();

            expect(fixture.componentInstance.select().scrollStrategy).toBeInstanceOf(KbqRepositionScrollStrategy);
        });

        it('should let an explicitly provided scroll strategy win over the default', () => {
            const closeStrategy = () => TestBed.inject(Overlay).scrollStrategies.close();

            TestBed.configureTestingModule({
                imports: [StandaloneSelect],
                providers: [{ provide: KBQ_SELECT_SCROLL_STRATEGY, useValue: closeStrategy }]
            });

            const fixture = TestBed.createComponent(StandaloneSelect);

            fixture.detectChanges();

            expect(fixture.componentInstance.select().scrollStrategy).toBeInstanceOf(CloseScrollStrategy);
        });
    });

    describe('footer', () => {
        let fixture: ComponentFixture<SelectWithFooter>;
        let trigger: HTMLElement;

        const open = async () => {
            trigger.click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        };

        const getFooter = () => overlayContainerElement.querySelector<HTMLElement>('.kbq-select__footer')!;
        const getFooterItem = () => overlayContainerElement.querySelector<HTMLElement>('.kbq-select__footer-item')!;
        const getFooterLink = () => overlayContainerElement.querySelector<HTMLElement>('.kbq-select__footer a')!;
        const getPanel = () => overlayContainerElement.querySelector<HTMLElement>('.kbq-select__panel')!;

        const dispatchModifiedKeydown = async (
            target: HTMLElement,
            keyCode: number,
            modifier?: 'shiftKey' | 'altKey'
        ) => {
            const event = createKeyboardEvent('keydown', keyCode);

            if (modifier) {
                Object.defineProperty(event, modifier, { get: () => true });
            }

            dispatchEvent(target, event);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            return event;
        };

        const tab = (target: HTMLElement) => dispatchModifiedKeydown(target, TAB);
        const shiftTab = (target: HTMLElement) => dispatchModifiedKeydown(target, TAB, 'shiftKey');

        /** Focus is flaky in unit tests, so a restore is asserted through the call rather than the result. */
        const spyOnHostFocus = () => vi.spyOn(fixture.nativeElement.querySelector('.kbq-select'), 'focus');

        const setUp = (footer: FooterContent) => {
            configureKbqSelectTestingModule([SelectWithFooter]);
            fixture = TestBed.createComponent(SelectWithFooter);
            fixture.componentInstance.footer = footer;
            fixture.detectChanges();
            trigger = fixture.debugElement.query(By.css('.kbq-select__trigger')).nativeElement;
        };

        describe('with an action row', () => {
            beforeEach(() => setUp('action'));

            it('should move focus to the action row on TAB instead of closing the panel', async () => {
                await open();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                await tab(getPanel());

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(document.activeElement).toBe(getFooterItem());
            });

            it('should close the panel and return focus to the host on a second TAB', async () => {
                await open();
                await tab(getPanel());

                const focusSpy = spyOnHostFocus();

                await tab(getFooterItem());

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
                expect(focusSpy).toHaveBeenCalled();
            });

            it('should close the panel on SHIFT + TAB rather than stepping into the footer', async () => {
                await open();
                await shiftTab(getPanel());

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should leave ENTER to the action row instead of selecting an option', async () => {
                await open();
                await tab(getPanel());

                const event = createKeyboardEvent('keydown', ENTER);

                dispatchEvent(getFooterItem(), event);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                // Left un-prevented, so the native button activates and the consumer's handler runs.
                expect(event.defaultPrevented).toBe(false);
                expect(fixture.componentInstance.select().selected).toBeFalsy();
            });

            it('should not steer the option list while focus is on the action row', async () => {
                await open();
                await tab(getPanel());
                dispatchKeyboardEvent(getFooterItem(), 'keydown', DOWN_ARROW);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(document.activeElement).toBe(getFooterItem());
            });

            it('should close the panel on ESCAPE while the action row holds focus', async () => {
                await open();
                await tab(getPanel());

                const focusSpy = spyOnHostFocus();

                dispatchKeyboardEvent(getFooterItem(), 'keydown', ESCAPE);
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
                expect(focusSpy).toHaveBeenCalled();
            });

            it('should close the panel on ALT + arrow while the action row holds focus', async () => {
                await open();
                await tab(getPanel());
                await dispatchModifiedKeydown(getFooterItem(), UP_ARROW, 'altKey');

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should close the panel and restore focus to the host when the action row is activated', async () => {
                await open();

                const focusSpy = spyOnHostFocus();

                getFooterItem().focus();
                getFooterItem().click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
                expect(focusSpy).toHaveBeenCalled();
            });

            it('should return focus to the host when a click blurs the footer', async () => {
                await open();

                const focusSpy = spyOnHostFocus();

                // Clicking a part of the footer that takes no focus of its own blurs to the body, which
                // would otherwise restart the tab order at the top of the document. jsdom's `click()`
                // moves no focus, so the blur a real browser performs first is made explicit here.
                (document.activeElement as HTMLElement | null)?.blur();
                getFooter().click();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
                expect(focusSpy).toHaveBeenCalled();
            });

            it('should have no accessibility violations with the panel open', async () => {
                // axe-core runs its checks on timers.
                vi.useRealTimers();
                trigger.click();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                await expect(getPanel()).toHaveNoViolations();
            });
        });

        describe('with an action row and a link', () => {
            beforeEach(() => setUp('action-and-link'));

            it('should step through every control before closing the panel', async () => {
                await open();
                await tab(getPanel());

                expect(document.activeElement).toBe(getFooterItem());

                await tab(getFooterItem());

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(document.activeElement).toBe(getFooterLink());

                await tab(getFooterLink());

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });

            it('should step back through the footer on SHIFT + TAB', async () => {
                await open();
                await tab(getPanel());
                await tab(getFooterItem());
                await shiftTab(getFooterLink());

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(document.activeElement).toBe(getFooterItem());
            });

            it('should close the panel on SHIFT + TAB from the first control', async () => {
                await open();
                await tab(getPanel());
                await shiftTab(getFooterItem());

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });
        });

        describe('with a plain link', () => {
            beforeEach(() => setUp('link'));

            it('should reach a footer link on TAB, not only a marked action row', async () => {
                await open();
                await tab(getPanel());

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(document.activeElement).toBe(getFooterLink());
            });
        });

        describe('with a disabled action row', () => {
            beforeEach(() => setUp('disabled-action'));

            it('should keep closing the panel on TAB, since focus cannot land on the row', async () => {
                await open();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                await tab(getPanel());

                // Swallowing TAB here would leave it dead for as long as the panel stays open.
                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });
        });

        describe('with a disabled action row before a link', () => {
            beforeEach(() => setUp('disabled-action-and-link'));

            it('should skip the disabled row and land on the link', async () => {
                await open();
                await tab(getPanel());

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(document.activeElement).toBe(getFooterLink());
            });
        });

        describe('with a link disabled by class', () => {
            beforeEach(() => setUp('disabled-link'));

            it('should keep closing the panel on TAB', async () => {
                await open();

                // An `a` cannot carry the `disabled` attribute, so `.kbq-disabled` is what marks it — and
                // `focus()` lands on it all the same, which is why the class has to be read explicitly.
                await tab(getPanel());

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });
        });

        describe('without an action row', () => {
            beforeEach(() => setUp('caption'));

            it('should keep closing the panel on TAB', async () => {
                await open();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);

                await tab(getPanel());

                expect(fixture.componentInstance.select().panelOpen).toBe(false);
            });
        });
    });

    describe('first-row anchor', () => {
        it('should not reposition the panel when the anchor has not changed', async () => {
            TestBed.configureTestingModule({ imports: [StandaloneSelect] });

            const fixture = TestBed.createComponent(StandaloneSelect);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select() as unknown as {
                open(): void;
                reanchorPanel(): void;
                setOverlayPosition(): void;
            };

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const setOverlayPosition = vi.spyOn(select, 'setOverlayPosition');

            select.reanchorPanel();

            // The anchor did not move, so this resize only refits the height and must not run the
            // horizontal pass again.
            expect(setOverlayPosition).not.toHaveBeenCalled();
        });
    });

    describe('horizontal overlay alignment', () => {
        const domRect = (box: Partial<DOMRect> = {}): DOMRect =>
            ({
                top: 0,
                bottom: 0,
                left: 0,
                right: 0,
                width: 0,
                height: 0,
                x: 0,
                y: 0,
                toJSON: () => ({}),
                ...box
            }) as DOMRect;

        type OverlayProbe = {
            calculateOverlayOffsetX(base: number): number[];
            setOverlayPosition(): void;
            resetOverlay(): void;
            getLiveTriggerRect(): DOMRect | undefined;
            getOverlayRect(): DOMRect;
            getOverlayOriginElement(): HTMLElement | undefined;
            overlayDir: {
                offsetX: number;
                overlayRef: {
                    overlayElement: HTMLElement;
                    hostElement: HTMLElement;
                    getDirection(): string;
                };
            };
            overlayMinWidth: string | number;
            overlayWidth: string | number;
            triggerRect: DOMRect | undefined;
        };

        const openProbe = async (): Promise<OverlayProbe> => {
            configureKbqSelectTestingModule([StandaloneSelect]);

            const fixture = TestBed.createComponent(StandaloneSelect);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.componentInstance.select().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            return fixture.componentInstance.select() as unknown as OverlayProbe;
        };

        const stubWidth = (probe: OverlayProbe, clientWidth: number) => {
            Object.defineProperty(probe.overlayDir.overlayRef.hostElement, 'clientWidth', {
                configurable: true,
                get: () => clientWidth
            });
        };

        it('should flip a narrow LTR trigger left without clearing minWidth', async () => {
            const probe = await openProbe();
            const pane = probe.overlayDir.overlayRef.overlayElement;

            stubWidth(probe, 1000);
            vi.spyOn(probe.overlayDir.overlayRef, 'getDirection').mockReturnValue('ltr');
            vi.spyOn(probe, 'getLiveTriggerRect').mockReturnValue(
                domRect({ left: 920, right: 1000, width: 80, x: 920, height: 32, bottom: 32 })
            );
            vi.spyOn(probe, 'getOverlayRect').mockReturnValue(domRect({ width: 200, height: 80 }));
            pane.style.minWidth = '200px';

            const [offset] = probe.calculateOverlayOffsetX(0);

            expect(offset).toBe(80 - 200);
            expect(pane.style.minWidth).toBe('200px');
            // Opening the panel sets `max-width: unset`. A flip must leave that alone.
            expect(pane.style.maxWidth).toBe('unset');
        });

        it('should flip a narrow RTL trigger right without clearing minWidth', async () => {
            const probe = await openProbe();
            const pane = probe.overlayDir.overlayRef.overlayElement;

            stubWidth(probe, 1000);
            vi.spyOn(probe.overlayDir.overlayRef, 'getDirection').mockReturnValue('rtl');
            vi.spyOn(probe, 'getLiveTriggerRect').mockReturnValue(
                domRect({ left: 0, right: 40, width: 40, height: 32, bottom: 32 })
            );
            vi.spyOn(probe, 'getOverlayRect').mockReturnValue(domRect({ width: 200, height: 80 }));
            pane.style.minWidth = '200px';

            const [offset] = probe.calculateOverlayOffsetX(0);

            expect(offset).toBe(200 - 40);
            expect(pane.style.minWidth).toBe('200px');
            expect(pane.style.maxWidth).toBe('unset');
        });

        it('should shrink a trigger that runs past the right edge and keep the left anchor', async () => {
            const probe = await openProbe();
            const pane = probe.overlayDir.overlayRef.overlayElement;

            stubWidth(probe, 1200);
            vi.spyOn(probe.overlayDir.overlayRef, 'getDirection').mockReturnValue('ltr');
            vi.spyOn(probe, 'getLiveTriggerRect').mockReturnValue(
                domRect({ left: 20, right: 1220, width: 1200, height: 32, bottom: 32 })
            );
            vi.spyOn(probe, 'getOverlayRect').mockReturnValue(domRect({ width: 1200, height: 80 }));
            pane.style.minWidth = '1200px';

            const [offset, maxWidth] = probe.calculateOverlayOffsetX(0);

            // 1200 - 20 - 8. The trigger's right edge is off-screen, so it stays on the left anchor.
            expect(offset).toBe(0);
            expect(maxWidth).toBe(1172);
            expect(pane.style.maxWidth).toBe('1172px');
            expect(pane.style.minWidth).toBe('');
        });

        it('should keep an RTL panel on the trigger when the trigger crosses the right edge', async () => {
            const probe = await openProbe();
            const pane = probe.overlayDir.overlayRef.overlayElement;

            stubWidth(probe, 1200);
            vi.spyOn(probe.overlayDir.overlayRef, 'getDirection').mockReturnValue('rtl');
            vi.spyOn(probe, 'getLiveTriggerRect').mockReturnValue(
                domRect({ left: 42, right: 1224, width: 1182, height: 32, bottom: 32 })
            );
            vi.spyOn(probe, 'getOverlayRect').mockReturnValue(domRect({ width: 1182, height: 80 }));
            pane.style.minWidth = '1182px';
            pane.style.maxWidth = 'unset';

            const [offset, maxWidth] = probe.calculateOverlayOffsetX(0);

            expect(offset).toBe(0);
            expect(maxWidth).toBeUndefined();
            expect(pane.style.minWidth).toBe('1182px');
            expect(pane.style.maxWidth).toBe('unset');
        });

        it('should shrink an RTL panel toward the on-screen edge when the trigger starts off-screen', async () => {
            const probe = await openProbe();
            const pane = probe.overlayDir.overlayRef.overlayElement;

            stubWidth(probe, 1200);
            vi.spyOn(probe.overlayDir.overlayRef, 'getDirection').mockReturnValue('rtl');
            vi.spyOn(probe, 'getLiveTriggerRect').mockReturnValue(
                domRect({ left: -100, right: 1068, width: 1168, height: 32, bottom: 32 })
            );
            vi.spyOn(probe, 'getOverlayRect').mockReturnValue(domRect({ width: 1168, height: 80 }));
            pane.style.minWidth = '1168px';

            const [offset, maxWidth] = probe.calculateOverlayOffsetX(0);

            // Right edge stays on the trigger. 1068 - 8 of room remains inside the viewport.
            expect(offset).toBe(0);
            expect(maxWidth).toBe(1060);
            expect(pane.style.maxWidth).toBe('1060px');
            expect(pane.style.minWidth).toBe('');
        });

        it('should clamp an on-screen LTR trigger to the larger side', async () => {
            const probe = await openProbe();
            const pane = probe.overlayDir.overlayRef.overlayElement;
            const widths = [1100, 992];

            stubWidth(probe, 1000);
            vi.spyOn(probe.overlayDir.overlayRef, 'getDirection').mockReturnValue('ltr');
            vi.spyOn(probe, 'getLiveTriggerRect').mockReturnValue(
                domRect({ left: 920, right: 1000, width: 80, height: 32, bottom: 32 })
            );
            vi.spyOn(probe, 'getOverlayRect').mockImplementation(() => domRect({ width: widths.shift() ?? 992 }));
            pane.style.minWidth = '1100px';

            const [offset, maxWidth] = probe.calculateOverlayOffsetX(0);

            // 1000 - 8 on the left, not the 72px left beside the trigger.
            expect(maxWidth).toBe(992);
            expect(offset).toBe(80 - 992);
            expect(pane.style.maxWidth).toBe('992px');
            expect(pane.style.minWidth).toBe('');
        });

        it('should clamp an on-screen RTL trigger to the larger side', async () => {
            const probe = await openProbe();
            const pane = probe.overlayDir.overlayRef.overlayElement;
            const widths = [1100, 992];

            stubWidth(probe, 1000);
            vi.spyOn(probe.overlayDir.overlayRef, 'getDirection').mockReturnValue('rtl');
            vi.spyOn(probe, 'getLiveTriggerRect').mockReturnValue(
                domRect({ left: 0, right: 80, width: 80, height: 32, bottom: 32 })
            );
            vi.spyOn(probe, 'getOverlayRect').mockImplementation(() => domRect({ width: widths.shift() ?? 992 }));
            pane.style.minWidth = '1100px';

            const [offset, maxWidth] = probe.calculateOverlayOffsetX(0);

            expect(maxWidth).toBe(992);
            expect(offset).toBe(992 - 80);
            expect(pane.style.maxWidth).toBe('992px');
            expect(pane.style.minWidth).toBe('');
        });

        it('should apply the width calculateOverlayOffsetX returns', async () => {
            const probe = await openProbe();
            const pane = probe.overlayDir.overlayRef.overlayElement;

            stubWidth(probe, 400);
            vi.spyOn(probe, 'getOverlayRect').mockReturnValue(domRect({ left: -20, right: 300, width: 200 }));
            vi.spyOn(probe, 'calculateOverlayOffsetX').mockReturnValue([12, 80]);

            probe.setOverlayPosition();

            expect(probe.overlayDir.offsetX).toBe(12);
            expect(pane.style.maxWidth).toBe('80px');
            expect(pane.style.minWidth).toBe('');
        });

        it('should shrink only when neither side fits and offset from the width after the clamp', async () => {
            const probe = await openProbe();
            const pane = probe.overlayDir.overlayRef.overlayElement;
            const widths = [200, 100];

            stubWidth(probe, 160);
            vi.spyOn(probe.overlayDir.overlayRef, 'getDirection').mockReturnValue('ltr');
            vi.spyOn(probe, 'getLiveTriggerRect').mockReturnValue(
                domRect({ left: 112, right: 152, width: 40, height: 32, bottom: 32 })
            );
            vi.spyOn(probe, 'getOverlayRect').mockImplementation(() => domRect({ width: widths.shift() ?? 100 }));
            pane.style.minWidth = '200px';

            const [offset, maxWidth] = probe.calculateOverlayOffsetX(0);

            // Clamped to 144px on the wider left side, then measured at 100px: offset uses 100, not 200 or 144.
            expect(offset).toBe(40 - 100);
            expect(maxWidth).toBe(144);
            expect(pane.style.maxWidth).toBe('144px');
            expect(pane.style.minWidth).toBe('');
        });

        it('should measure the next pass from the restored min and max', async () => {
            const probe = await openProbe();
            const pane = probe.overlayDir.overlayRef.overlayElement;

            stubWidth(probe, 160);
            vi.spyOn(probe.overlayDir.overlayRef, 'getDirection').mockReturnValue('ltr');
            vi.spyOn(probe, 'getLiveTriggerRect').mockReturnValue(
                domRect({ left: 8, right: 48, width: 40, height: 32, bottom: 32 })
            );
            vi.spyOn(probe, 'getOverlayRect').mockReturnValue(domRect({ width: 200 }));
            probe.calculateOverlayOffsetX(0);

            expect(pane.style.minWidth).toBe('');

            probe.overlayMinWidth = 200;
            probe.overlayWidth = '';
            probe.resetOverlay();

            expect(pane.style.maxWidth).toBe('unset');
            expect(pane.style.minWidth).toBe('200px');
            expect(probe.overlayDir.offsetX).toBe(0);

            stubWidth(probe, 1000);
            vi.spyOn(probe, 'getLiveTriggerRect').mockReturnValue(
                domRect({ left: 400, right: 480, width: 80, height: 32, bottom: 32 })
            );
            probe.calculateOverlayOffsetX(0);

            expect(pane.style.minWidth).toBe('200px');
            expect(pane.style.maxWidth).toBe('unset');
        });

        it('should keep the previous trigger rect when the live one is empty', async () => {
            const probe = await openProbe();
            const previous = domRect({ left: 10, right: 50, width: 40, height: 20, bottom: 20 });
            const origin = probe.getOverlayOriginElement();

            probe.triggerRect = previous;
            vi.spyOn(origin!, 'getBoundingClientRect').mockReturnValue(domRect({}));

            expect(probe.getLiveTriggerRect()).toBe(previous);
        });
    });

    describe('viewport cap', () => {
        const emptyRect = {
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
            width: 0,
            height: 0,
            x: 0,
            y: 0,
            toJSON: () => ({})
        } as DOMRect;

        /** A detached element measures as nothing, so a stub cannot hide a read of one. */
        const whenConnected = (rect: DOMRect) =>
            function (this: Element) {
                return this.isConnected ? rect : emptyRect;
            };

        /** Opens a select whose trigger leaves less than the 256px seed cap below it. */
        const openWithTightRoom = async () => {
            TestBed.configureTestingModule({ imports: [StandaloneSelect] });

            const fixture = TestBed.createComponent(StandaloneSelect);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select();
            const origin = select.trigger()!.nativeElement;

            // jsdom reports `clientWidth` 0. CDK then narrows the viewport to a negative width, the fit
            // check stops meaning anything, and the fallback can settle on `above` — whose room does not
            // grow when the viewport gets taller.
            const clientWidth = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1280);
            const clientHeight = vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(320);
            // Installed before `open` so the scroll subscription records this trigger, not the jsdom box.
            // A real `DOMRect` makes `top` and `bottom` read-only, and the scroll test moves both.
            const triggerRect = {
                top: 40,
                bottom: 80,
                left: 0,
                right: 120,
                width: 120,
                height: 40,
                x: 0,
                y: 40,
                toJSON: () => ({})
            };
            const rect = vi
                .spyOn(origin, 'getBoundingClientRect')
                .mockImplementation(whenConnected(triggerRect as DOMRect));

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            // A zero pane height is "not laid out" and skips the cap. Short enough to fit below the
            // trigger inside the 320px viewport, so the overlay settles on the side whose room grows.
            const pane = document.querySelector<HTMLElement>('.cdk-overlay-pane')!;
            const paneRect = vi.spyOn(pane, 'getBoundingClientRect').mockImplementation(
                whenConnected({
                    top: 80,
                    bottom: 180,
                    left: 0,
                    right: 180,
                    width: 180,
                    height: 100,
                    x: 0,
                    y: 80,
                    toJSON: () => ({})
                } as DOMRect)
            );

            return {
                select,
                clientHeight,
                triggerRect,
                restore: () => {
                    clientWidth.mockRestore();
                    clientHeight.mockRestore();
                    rect.mockRestore();
                    paneRect.mockRestore();
                }
            };
        };

        it('should not read the option list after the panel has closed', async () => {
            TestBed.configureTestingModule({ imports: [StandaloneSelect] });

            const fixture = TestBed.createComponent(StandaloneSelect);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select();

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const pane = document.querySelector<HTMLElement>('.cdk-overlay-pane')!;

            pane.style.maxHeight = '120px';
            select.close();

            // Still capped until detach. Clearing it while the pane is under the pointer grows the list
            // and the option that slides under the cursor gets committed.
            expect(pane.style.maxHeight).toBe('120px');

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            // Cleared once the pane has detached. CDK's detach does not remove an inline max-height.
            expect(pane.style.maxHeight).toBe('');

            expect(() => (select as unknown as { setOverlayPosition(): void }).setOverlayPosition()).not.toThrow();
        });

        it('should cap the pane, leave the list token alone, and release the cap when the room grows', async () => {
            const { select, clientHeight, restore } = await openWithTightRoom();

            try {
                (select as unknown as { setOverlayPosition(): void }).setOverlayPosition();

                const pane = document.querySelector<HTMLElement>('.cdk-overlay-pane')!;
                const content = document.querySelector<HTMLElement>('.kbq-select__content')!;
                const capped = parseFloat(pane.style.maxHeight);

                // Inline on the pane, never on the list: the list's max-height is the stylesheet token.
                expect(pane.classList.contains('kbq-connected-overlay_below')).toBe(true);
                expect(capped).toBeGreaterThan(0);
                expect(capped).toBeLessThan(256);
                expect(content.style.maxHeight).toBe('');

                clientHeight.mockReturnValue(900);
                (select as unknown as { setOverlayPosition(): void }).setOverlayPosition();

                expect(pane.style.maxHeight).toBe('');
                expect(content.style.maxHeight).toBe('');
            } finally {
                restore();
            }
        });

        it('should not cap the pane while it overlaps the trigger', async () => {
            const { select, restore } = await openWithTightRoom();

            try {
                const overlayRef = (
                    select as unknown as {
                        overlayDir: { overlayRef: { updatePosition(): void; overlayElement: HTMLElement } };
                    }
                ).overlayDir.overlayRef;
                const updatePosition = overlayRef.updatePosition.bind(overlayRef);

                vi.spyOn(overlayRef, 'updatePosition').mockImplementation(() => {
                    updatePosition();
                    overlayRef.overlayElement.classList.add('kbq-connected-overlay_overlap');
                });

                (select as unknown as { setOverlayPosition(): void }).setOverlayPosition();

                expect(overlayRef.overlayElement.style.maxHeight).toBe('');
            } finally {
                restore();
            }
        });

        it('should not cap a virtualized list', async () => {
            const { select, restore } = await openWithTightRoom();

            try {
                select.withVirtualScroll = true;
                (select as unknown as { setOverlayPosition(): void }).setOverlayPosition();

                expect(document.querySelector<HTMLElement>('.cdk-overlay-pane')!.style.maxHeight).toBe('');
            } finally {
                restore();
            }
        });

        it('should not read the option list before the overlay has attached', async () => {
            TestBed.configureTestingModule({ imports: [StandaloneSelect] });

            const fixture = TestBed.createComponent(StandaloneSelect);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select();

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const probed = select as unknown as {
                overlayDir: { overlayRef: { hasAttached(): boolean; overlayElement: HTMLElement } };
                optionsContainer(): unknown;
                measurePanelChrome(): boolean;
                applyPaneViewportCap(): void;
            };
            const hasAttached = vi.spyOn(probed.overlayDir.overlayRef, 'hasAttached').mockReturnValue(false);
            const optionsContainer = vi.spyOn(probed, 'optionsContainer').mockImplementation(() => {
                throw new Error('NG0951');
            });

            try {
                const pane = probed.overlayDir.overlayRef.overlayElement;

                pane.style.maxHeight = '80px';

                expect(probed.measurePanelChrome()).toBe(false);
                probed.applyPaneViewportCap();

                expect(pane.style.maxHeight).toBe('');
                expect(optionsContainer).not.toHaveBeenCalled();
            } finally {
                hasAttached.mockRestore();
                optionsContainer.mockRestore();
            }
        });

        it('should count a search field and a footer in the panel chrome', async () => {
            TestBed.configureTestingModule({ imports: [SelectWithSearchAndFooter] });

            const fixture = TestBed.createComponent(SelectWithSearchAndFooter);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select();

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const measured = select as unknown as {
                measurePanelChrome(): boolean;
                panelChromeHeight: number;
            };
            const pane = document.querySelector<HTMLElement>('.cdk-overlay-pane')!;
            const search = document.querySelector<HTMLElement>('.kbq-select__search-container');
            const footer = document.querySelector<HTMLElement>('.kbq-select__footer');
            const box = (height: number): DOMRect =>
                ({
                    top: 0,
                    bottom: height,
                    left: 0,
                    right: 160,
                    width: 160,
                    height,
                    x: 0,
                    y: 0,
                    toJSON: () => ({})
                }) as DOMRect;

            expect(search).toBeTruthy();
            expect(footer).toBeTruthy();

            vi.spyOn(pane, 'getBoundingClientRect').mockImplementation(whenConnected(box(200)));
            expect(measured.measurePanelChrome()).toBe(true);

            const withoutSiblings = measured.panelChromeHeight;

            vi.spyOn(search!, 'getBoundingClientRect').mockImplementation(whenConnected(box(40)));
            vi.spyOn(footer!, 'getBoundingClientRect').mockImplementation(whenConnected(box(32)));
            expect(measured.measurePanelChrome()).toBe(true);
            expect(measured.panelChromeHeight - withoutSiblings).toBe(72);
        });

        it('should refit a single-line panel when the window is resized', async () => {
            TestBed.configureTestingModule({ imports: [StandaloneSelect] });

            const fixture = TestBed.createComponent(StandaloneSelect);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select();

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const refit = vi.spyOn(select as unknown as { refitPaneToViewport(): void }, 'refitPaneToViewport');

            window.dispatchEvent(new Event('resize'));
            await vi.advanceTimersByTimeAsync(50);

            expect(refit).toHaveBeenCalledTimes(1);
        });

        it('should rerun horizontal fit when a resize changes the viewport width', async () => {
            TestBed.configureTestingModule({ imports: [StandaloneSelect] });

            const fixture = TestBed.createComponent(StandaloneSelect);

            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const select = fixture.componentInstance.select();

            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const probed = select as unknown as {
                setOverlayPosition(): void;
                overlayDir: { overlayRef: { hostElement: HTMLElement } };
            };
            const setOverlayPosition = vi.spyOn(probed, 'setOverlayPosition');

            Object.defineProperty(probed.overlayDir.overlayRef.hostElement, 'clientWidth', {
                configurable: true,
                get: () => 1400
            });

            window.dispatchEvent(new Event('resize'));
            await vi.advanceTimersByTimeAsync(50);

            expect(setOverlayPosition).toHaveBeenCalled();
        });

        it('should recompute the pane cap when a scroll moves the trigger', async () => {
            const { select, triggerRect, restore } = await openWithTightRoom();

            try {
                const probed = select as unknown as { setOverlayPosition(): void; applyPaneViewportCap(): void };

                probed.setOverlayPosition();

                const pane = document.querySelector<HTMLElement>('.cdk-overlay-pane')!;
                const capped = parseFloat(pane.style.maxHeight);

                expect(capped).toBeGreaterThan(0);

                const apply = vi.spyOn(probed, 'applyPaneViewportCap');

                document.dispatchEvent(new Event('scroll'));
                await vi.advanceTimersByTimeAsync(50);

                // The trigger did not move, so the list keeps its scroll offset.
                expect(apply).not.toHaveBeenCalled();
                expect(pane.style.maxHeight).toBe(`${capped}px`);

                triggerRect.top = 200;
                triggerRect.y = 200;
                triggerRect.bottom = 240;
                document.dispatchEvent(new Event('scroll'));
                await vi.advanceTimersByTimeAsync(50);

                expect(apply).toHaveBeenCalled();
                expect(parseFloat(pane.style.maxHeight)).toBeLessThan(capped);
            } finally {
                restore();
            }
        });

        it('should refresh the key manager page size when a resize changes the list height', async () => {
            const { select, restore } = await openWithTightRoom();

            try {
                const content = document.querySelector<HTMLElement>('.kbq-select__content')!;
                let listHeight = 256;

                vi.spyOn(select.options.first, 'getHeight').mockReturnValue(32);
                vi.spyOn(content, 'getClientRects').mockImplementation(
                    () => [{ height: listHeight }] as unknown as DOMRectList
                );

                const withScrollSize = vi.spyOn(select.keyManager, 'withScrollSize');

                listHeight = 96;
                window.dispatchEvent(new Event('resize'));
                await vi.advanceTimersByTimeAsync(50);

                expect(withScrollSize).toHaveBeenCalledWith(3);
            } finally {
                restore();
            }
        });
    });

    describe('localeConfiguration', () => {
        @Component({
            imports: [KbqFormFieldModule, KbqSelectModule],
            template: `
                <kbq-form-field>
                    <kbq-select multiple selectAll [localeOverrides]="localeConfiguration">
                        <kbq-option value="steak">Steak</kbq-option>
                    </kbq-select>
                </kbq-form-field>
            `
        })
        class SelectWithLocaleConfiguration {
            localeConfiguration: KbqPartialLocaleData | undefined;
        }

        const openPanel = (fixture: ComponentFixture<SelectWithLocaleConfiguration>): void => {
            getSelectDebugElement(fixture.debugElement).componentInstance.open();
            fixture.detectChanges();
        };

        const selectAllText = (): string => document.querySelector('.kbq-select__select-all')!.textContent!.trim();

        it('should follow the active locale by default', () => {
            const fixture = createComponent(SelectWithLocaleConfiguration, [
                KbqLocaleServiceModule
            ]);

            openPanel(fixture);

            expect(selectAllText()).toBe(ruRULocaleData.select.selectAll);
        });

        it('should override the strings of that one instance', () => {
            const fixture = createComponent(SelectWithLocaleConfiguration, [
                KbqLocaleServiceModule
            ]);

            fixture.componentInstance.localeConfiguration = { select: { selectAll: 'Everything' } };
            fixture.detectChanges();
            openPanel(fixture);

            expect(selectAllText()).toBe('Everything');
        });
    });

    describe('overlay layer', () => {
        @Component({
            imports: [KbqFormFieldModule, KbqSelectModule, KbqOverlayLayer],
            template: `
                <div kbqOverlayLayer>
                    <kbq-form-field>
                        <kbq-select #inside placeholder="Inside">
                            <kbq-option value="steak">Steak</kbq-option>
                        </kbq-select>
                    </kbq-form-field>
                </div>
                <kbq-form-field>
                    <kbq-select #outside placeholder="Outside">
                        <kbq-option value="pizza">Pizza</kbq-option>
                    </kbq-select>
                </kbq-form-field>
            `
        })
        class SelectInOverlayLayer {
            readonly inside = viewChild.required('inside', { read: KbqSelect });
            readonly outside = viewChild.required('outside', { read: KbqSelect });
        }

        let fixture: ComponentFixture<SelectInOverlayLayer>;

        const getLayer = (): HTMLElement =>
            fixture.nativeElement.querySelector('[kbqOverlayLayer] > .kbq-overlay-layer');

        const openPanel = async (select: KbqSelect): Promise<HTMLElement> => {
            select.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            return select.panel()!.nativeElement.closest('.cdk-overlay-pane').parentElement;
        };

        const clickOutside = async (): Promise<void> => {
            document.body.click();
            // The closing actions pass through an rxjs `delay(0)`.
            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();
        };

        beforeEach(async () => {
            configureKbqSelectTestingModule([SelectInOverlayLayer]);
            fixture = TestBed.createComponent(SelectInOverlayLayer);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        });

        it('should render the panel of a select inside the element into its overlay layer', async () => {
            const overlayHost = await openPanel(fixture.componentInstance.inside());

            expect(overlayHost.parentElement).toBe(getLayer());
        });

        it('should keep the panel of a select outside the element in the application-wide container', async () => {
            const overlayHost = await openPanel(fixture.componentInstance.outside());

            expect(overlayHost.parentElement).toBe(overlayContainerElement);
        });

        it('should close the layered panel on an outside click while other overlays are open', async () => {
            const select = fixture.componentInstance.inside();
            const otherOverlays = [document.createElement('div'), document.createElement('div')];

            await openPanel(select);
            overlayContainerElement.append(...otherOverlays);
            await clickOutside();

            expect(select.panelOpen).toBe(false);

            otherOverlays.forEach((overlay) => overlay.remove());
        });

        it('should keep the layered panel open on an outside click while a modal is open', async () => {
            const select = fixture.componentInstance.inside();
            const modalOverlay = document.createElement('div');

            modalOverlay.classList.add('kbq-modal-overlay');
            await openPanel(select);
            overlayContainerElement.appendChild(modalOverlay);
            await clickOutside();

            expect(select.panelOpen).toBe(true);

            modalOverlay.remove();
        });
    });

    describe('called from an effect', () => {
        @Component({
            imports: [KbqFormFieldModule, KbqSelectModule, ReactiveFormsModule],
            template: `
                <kbq-form-field>
                    <kbq-select [formControl]="control">
                        @for (option of options(); track option) {
                            <kbq-option [value]="option">{{ option }}</kbq-option>
                        }
                    </kbq-select>
                </kbq-form-field>
            `
        })
        class SelectDrivenByEffects {
            readonly select = viewChild.required(KbqSelect);

            readonly options = signal(['steak', 'pizza']);
            readonly control = new FormControl<string | null>(null);
            readonly wantOpen = signal(false);
            readonly toggles = signal(0);
            readonly closeOnOptionsChange = signal(false);
            readonly writtenValue = signal<string | null>(null);
            readonly runs = { open: 0, toggle: 0, close: 0, write: 0 };

            constructor() {
                effect(() => {
                    if (!this.wantOpen()) return;

                    this.runs.open++;
                    this.select().open();
                });

                effect(() => {
                    if (!this.toggles() || this.runs.toggle >= 10) return;

                    this.runs.toggle++;
                    this.select().toggle();
                });

                effect(() => {
                    this.options();

                    if (!this.closeOnOptionsChange()) return;

                    this.runs.close++;
                    this.select().close();
                });

                effect(() => {
                    const value = this.writtenValue();

                    if (value === null || this.runs.write >= 10) return;

                    this.runs.write++;
                    this.control.setValue(value);
                });
            }
        }

        let fixture: ComponentFixture<SelectDrivenByEffects>;
        let select: KbqSelect;

        const settle = async (): Promise<void> => {
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        beforeEach(async () => {
            configureKbqSelectTestingModule([SelectDrivenByEffects]);
            fixture = TestBed.createComponent(SelectDrivenByEffects);
            await settle();
            select = fixture.componentInstance.select();
        });

        it('should not make an effect that opens it run again when the user closes it', async () => {
            fixture.componentInstance.wantOpen.set(true);
            await settle();

            expect(select.panelOpen).toBe(true);

            dispatchKeyboardEvent(select.elementRef.nativeElement, 'keydown', ESCAPE);
            await settle();

            expect(select.panelOpen).toBe(false);
            expect(fixture.componentInstance.runs.open).toBe(1);
        });

        it('should not loop when an effect toggles it', async () => {
            fixture.componentInstance.toggles.set(1);
            await settle();

            expect(select.panelOpen).toBe(true);
            expect(fixture.componentInstance.runs.toggle).toBe(1);
        });

        it('should stay openable when an effect closes it on an options change', async () => {
            fixture.componentInstance.closeOnOptionsChange.set(true);
            await settle();

            select.elementRef.nativeElement.click();
            await settle();

            expect(select.panelOpen).toBe(true);
            expect(fixture.componentInstance.runs.close).toBe(1);
        });

        it('should not make an effect that writes the form value run again when the user selects', async () => {
            fixture.componentInstance.writtenValue.set('steak');
            await settle();

            select.elementRef.nativeElement.click();
            await settle();
            (overlayContainerElement.querySelectorAll('kbq-option')[1] as HTMLElement).click();
            await settle();

            expect(select.panelOpen).toBe(false);
            expect(fixture.componentInstance.control.value).toBe('pizza');
            expect(fixture.componentInstance.runs.write).toBe(1);
        });
    });

    describe('delegated trigger', () => {
        const flush = () => vi.runOnlyPendingTimersAsync();

        /** The delegated trigger is published from an after-render effect, which this tick flushes. */
        const settle = async (fixture: ComponentFixture<unknown>) => {
            fixture.detectChanges();
            await Promise.resolve();
            fixture.detectChanges();

            if (vi.isFakeTimers()) await flush();
        };

        const comboboxes = (root: ParentNode): HTMLElement[] =>
            Array.from(root.querySelectorAll<HTMLElement>('[role="combobox"]'));

        const matcherButton = (root: ParentNode): HTMLButtonElement =>
            root.querySelector('[kbq-select-matcher]') as HTMLButtonElement;

        const listbox = (): HTMLElement | null =>
            overlayContainerElement.querySelector<HTMLElement>('[role="listbox"]');

        function focusViaSpy(): MockInstance {
            return vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');
        }

        describe('button matcher with tabIndex -1', () => {
            let fixture: ComponentFixture<SelectWithDelegatedButton>;
            let host: HTMLElement;
            let button: HTMLButtonElement;

            beforeEach(async () => {
                configureKbqSelectTestingModule([SelectWithDelegatedButton]);
                fixture = TestBed.createComponent(SelectWithDelegatedButton);
                await settle(fixture);
                host = getSelectElement(fixture);
                button = matcherButton(fixture.nativeElement);
            });

            afterEach(() => flush());

            it('should move focus, combobox semantics and open-state class onto the button', async () => {
                expect(comboboxes(fixture.nativeElement)).toEqual([button]);
                expect(host.getAttribute('role')).toBeNull();
                expect(host.getAttribute('aria-haspopup')).toBeNull();
                expect(host.getAttribute('aria-expanded')).toBeNull();
                expect(host.getAttribute('aria-controls')).toBeNull();
                expect(host.getAttribute('aria-label')).toBeNull();
                expect(host.getAttribute('tabindex')).toBe('-1');
                expect(fixture.nativeElement.querySelector('.kbq-select__trigger').getAttribute('tabindex')).toBeNull();
                expect(button.tabIndex).toBe(0);
                expect(button.getAttribute('role')).toBe('combobox');
                expect(button.getAttribute('aria-haspopup')).toBe('listbox');
                expect(button.getAttribute('aria-expanded')).toBe('false');
                expect(button.getAttribute('aria-controls')).toBeNull();
                expect(button.getAttribute('aria-label')).toBe('Pick a food');
                expect(button.classList.contains('kbq-select-delegated-open')).toBe(false);

                const focusVia = focusViaSpy();

                fixture.componentInstance.select().focus();
                expect(focusVia).toHaveBeenCalledWith(button, expect.any(String));

                button.click();
                await settle(fixture);

                const options = listbox();

                expect(fixture.componentInstance.select().panelOpen).toBe(true);
                expect(button.getAttribute('aria-expanded')).toBe('true');
                expect(button.getAttribute('aria-controls')).toBe(options?.id);
                expect(button.classList.contains('kbq-select-delegated-open')).toBe(true);
                expect(comboboxes(document)).toEqual([button]);
                expect(host.classList.contains('kbq-active')).toBe(true);

                fixture.componentInstance.select().close();
                await settle(fixture);

                expect(button.getAttribute('aria-expanded')).toBe('false');
                expect(button.getAttribute('aria-controls')).toBeNull();
                expect(button.classList.contains('kbq-select-delegated-open')).toBe(false);
            });

            it('should mark the control touched when focus leaves the button and keep focused while open', async () => {
                const select = fixture.componentInstance.select();

                button.focus();
                await settle(fixture);
                expect(select.focused()).toBe(true);
                expect(fixture.componentInstance.control.touched).toBe(false);

                select.open();
                await settle(fixture);
                button.blur();
                await settle(fixture);

                expect(select.focused()).toBe(true);
                expect(fixture.componentInstance.control.touched).toBe(false);

                select.close();
                await settle(fixture);
                button.focus();
                button.blur();
                fixture.detectChanges();

                expect(select.focused()).toBe(false);
                expect(fixture.componentInstance.control.touched).toBe(true);
            });

            it('should pass the keyboard modality to FocusMonitor.focusVia when the panel closes from the keyboard', async () => {
                const select = fixture.componentInstance.select();
                const focusVia = focusViaSpy();

                select.open();
                await settle(fixture);
                focusVia.mockClear();

                const panel = overlayContainerElement.querySelector('.kbq-select__panel') as HTMLElement;

                dispatchKeyboardEvent(panel, 'keydown', ESCAPE);
                await settle(fixture);

                expect(TestBed.inject(InputModalityDetector).mostRecentModality).toBe('keyboard');
                expect(focusVia).toHaveBeenCalledWith(button, 'keyboard');
                expect(select.panelOpen).toBe(false);
            });

            it('should pass the mouse modality to FocusMonitor.focusVia when a click selects an option', async () => {
                const select = fixture.componentInstance.select();
                const focusVia = focusViaSpy();

                select.open();
                await settle(fixture);

                const option = overlayContainerElement.querySelector('kbq-option') as HTMLElement;
                // jsdom leaves `buttons` at 0, which the modality detector reads as a screen-reader click.
                const mouseDown = new MouseEvent('mousedown', { bubbles: true, cancelable: true, detail: 1 });

                Object.defineProperty(mouseDown, 'buttons', { get: () => 1 });
                TestBed.inject(DOCUMENT).dispatchEvent(mouseDown);
                option.click();
                await settle(fixture);

                expect(TestBed.inject(InputModalityDetector).mostRecentModality).toBe('mouse');
                expect(focusVia).toHaveBeenCalledWith(button, 'mouse');
                expect(fixture.componentInstance.control.value).toBe('a');
                expect(select.panelOpen).toBe(false);
            });

            it('should restore the button after Alt+ArrowUp and Tab', async () => {
                const select = fixture.componentInstance.select();
                const focusVia = focusViaSpy();
                const panelOf = () => overlayContainerElement.querySelector('.kbq-select__panel') as HTMLElement;

                select.open();
                await settle(fixture);
                focusVia.mockClear();

                const altUp = createKeyboardEvent('keydown', UP_ARROW);

                Object.defineProperty(altUp, 'altKey', { get: () => true });
                dispatchEvent(panelOf(), altUp);
                await settle(fixture);

                expect(focusVia).toHaveBeenCalledWith(button, 'keyboard');
                expect(select.panelOpen).toBe(false);

                select.open();
                await settle(fixture);
                focusVia.mockClear();

                // The footer takes the first Tabs. The Tab that leaves it closes the panel.
                for (let step = 0; select.panelOpen && step < 5; step++) {
                    const active = document.activeElement instanceof HTMLElement ? document.activeElement : panelOf();

                    dispatchKeyboardEvent(active, 'keydown', TAB);
                    await settle(fixture);
                }

                expect(focusVia).toHaveBeenCalledWith(button, 'keyboard');
                expect(select.panelOpen).toBe(false);
            });

            it('should return focus to the button from a footer click and leave an outside target alone', async () => {
                const select = fixture.componentInstance.select();
                const focusVia = focusViaSpy();
                const outside = fixture.nativeElement.querySelector('#outside') as HTMLButtonElement;

                select.open();
                await settle(fixture);
                focusVia.mockClear();

                (overlayContainerElement.querySelector('.footer-stay') as HTMLElement).click();
                await settle(fixture);

                expect(select.panelOpen).toBe(false);
                expect(focusVia).toHaveBeenCalledWith(button, expect.any(String));

                select.open();
                await settle(fixture);
                focusVia.mockClear();
                (overlayContainerElement.querySelector('.footer-leave') as HTMLElement).click();
                await settle(fixture);

                expect(select.panelOpen).toBe(false);
                expect(focusVia).not.toHaveBeenCalled();
                expect(document.activeElement).toBe(outside);
            });
        });

        it('should name the button from the form-field label and keep required and invalid state', async () => {
            configureKbqSelectTestingModule([SelectWithDelegatedButtonInField]);

            const fixture = TestBed.createComponent(SelectWithDelegatedButtonInField);

            await settle(fixture);

            const host = getSelectElement(fixture);
            const button = matcherButton(fixture.nativeElement);
            const label = fixture.nativeElement.querySelector('.kbq-form-field__label') as HTMLElement;

            expect(comboboxes(fixture.nativeElement)).toEqual([button]);
            expect(host.getAttribute('aria-labelledby')).toBeNull();
            expect(host.getAttribute('aria-label')).toBeNull();
            expect(button.getAttribute('aria-labelledby')).toBe(label.id);
            expect(button.getAttribute('aria-required')).toBe('true');
            expect(button.getAttribute('aria-invalid')).toBe('false');

            fixture.componentInstance.control.markAsTouched();
            await settle(fixture);

            expect(button.getAttribute('aria-invalid')).toBe('true');
            expect(host.getAttribute('aria-invalid')).toBeNull();

            fixture.componentInstance.control.disable();
            await settle(fixture);

            expect(button.getAttribute('aria-disabled')).toBe('true');
            expect(host.getAttribute('aria-disabled')).toBeNull();
        });

        it('should name the button and the listbox from an explicit aria-labelledby', async () => {
            configureKbqSelectTestingModule([SelectWithDelegatedLabelledby]);

            const fixture = TestBed.createComponent(SelectWithDelegatedLabelledby);

            await settle(fixture);

            const host = getSelectElement(fixture);
            const button = matcherButton(fixture.nativeElement);
            const select = fixture.debugElement.query(By.directive(KbqSelect)).componentInstance as KbqSelect;

            expect(host.getAttribute('aria-labelledby')).toBeNull();
            expect(host.getAttribute('aria-label')).toBeNull();
            expect(button.getAttribute('aria-labelledby')).toBe('external-select-label');
            expect(button.getAttribute('aria-label')).toBeNull();

            select.open();
            await settle(fixture);

            const options = listbox();

            expect(options?.getAttribute('aria-labelledby')).toBe('external-select-label');
            expect(options?.getAttribute('aria-label')).toBeNull();

            fixture.componentInstance.labelledBy.set('   ');
            await settle(fixture);

            expect(button.getAttribute('aria-labelledby')).toBeNull();
            expect(button.getAttribute('aria-label')).toBe('Country');
            expect(options?.getAttribute('aria-labelledby')).toBeNull();
            expect(options?.getAttribute('aria-label')).toBe('Country');

            fixture.componentInstance.labelledBy.set('  external-select-label  ');
            await settle(fixture);

            expect(button.getAttribute('aria-labelledby')).toBe('external-select-label');
            expect(button.getAttribute('aria-label')).toBeNull();
            expect(options?.getAttribute('aria-labelledby')).toBe('external-select-label');
            expect(options?.getAttribute('aria-label')).toBeNull();
        });

        it('should keep a name the button already has', async () => {
            configureKbqSelectTestingModule([SelectWithNamedDelegatedButton]);

            const fixture = TestBed.createComponent(SelectWithNamedDelegatedButton);

            await settle(fixture);

            const button = matcherButton(fixture.nativeElement);

            expect(button.getAttribute('aria-label')).toBe('Custom name');
            expect(button.getAttribute('role')).toBe('combobox');
        });

        it('should leave the host in charge when the matcher cannot take focus', async () => {
            configureKbqSelectTestingModule([SelectWithPlainMatcher]);

            const fixture = TestBed.createComponent(SelectWithPlainMatcher);

            await settle(fixture);

            const host = getSelectElement(fixture);
            const matcher = fixture.nativeElement.querySelector('kbq-select-matcher') as HTMLElement;

            expect(comboboxes(fixture.nativeElement)).toEqual([host]);
            expect(matcher.getAttribute('role')).toBeNull();
            expect(matcher.getAttribute('tabindex')).toBeNull();
            expect(host.getAttribute('aria-label')).toBe('Plain matcher');
            expect(host.getAttribute('tabindex')).toBe('-1');
        });

        it('should leave the host in charge for an ng-container trigger', async () => {
            configureKbqSelectTestingModule([SelectWithContainerTrigger]);

            const fixture = TestBed.createComponent(SelectWithContainerTrigger);

            await settle(fixture);

            const host = getSelectElement(fixture);

            expect(comboboxes(fixture.nativeElement)).toEqual([host]);
            expect(host.getAttribute('aria-label')).toBe('Container');
            expect(fixture.nativeElement.querySelector('.kbq-select__trigger')?.textContent).toContain('Projected');
            expect(fixture.nativeElement.querySelector('.kbq-select__trigger').getAttribute('tabindex')).toBeNull();
            expect(fixture.nativeElement.querySelectorAll('button').length).toBe(0);
        });

        it('should leave the host in charge when the projected trigger is not rendered', async () => {
            configureKbqSelectTestingModule([SelectWithHiddenTrigger]);

            const fixture = TestBed.createComponent(SelectWithHiddenTrigger);

            await settle(fixture);

            const host = getSelectElement(fixture);

            expect(fixture.componentInstance.select().empty()).toBe(true);
            expect(comboboxes(fixture.nativeElement)).toEqual([host]);
            expect(host.getAttribute('aria-label')).toBe('Hidden trigger');
            expect(fixture.nativeElement.querySelector('button')).toBeNull();
        });

        it('should leave the host in charge of an empty projection', async () => {
            configureKbqSelectTestingModule([SelectWithEmptyProjection]);

            const fixture = TestBed.createComponent(SelectWithEmptyProjection);

            await settle(fixture);

            const host = getSelectElement(fixture);

            expect(comboboxes(fixture.nativeElement)).toEqual([host]);
            expect(host.getAttribute('role')).toBe('combobox');
            expect(host.getAttribute('aria-haspopup')).toBe('listbox');
            expect(host.getAttribute('aria-expanded')).toBe('false');
            expect(host.getAttribute('aria-label')).toBe('Empty');
            expect(host.getAttribute('tabindex')).toBe('-1');
            expect(fixture.nativeElement.querySelector('.kbq-select__trigger').getAttribute('tabindex')).toBeNull();
        });

        it('should have no axe violations while a delegated button in a form field is closed', async () => {
            // axe waits on timers. This suite fakes them, so the run would never settle.
            vi.useRealTimers();
            configureKbqSelectTestingModule([SelectWithDelegatedButtonInField]);

            const fixture = TestBed.createComponent(SelectWithDelegatedButtonInField);

            await settle(fixture);
            await expect(fixture.nativeElement).toHaveNoViolations();
        });

        it('should have no axe violations while a delegated button in a form field is open', async () => {
            vi.useRealTimers();
            configureKbqSelectTestingModule([SelectWithDelegatedButtonInField]);

            const fixture = TestBed.createComponent(SelectWithDelegatedButtonInField);

            await settle(fixture);
            fixture.debugElement.query(By.css('[kbq-select-matcher]')).nativeElement.click();
            await settle(fixture);
            await expect(overlayContainerElement).toHaveNoViolations();
        });

        it('should keep the button as the combobox when only the form control is disabled', async () => {
            vi.useRealTimers();
            configureKbqSelectTestingModule([SelectWithDelegatedButtonInField]);

            const fixture = TestBed.createComponent(SelectWithDelegatedButtonInField);

            await settle(fixture);
            fixture.componentInstance.control.disable();
            await settle(fixture);

            const button = matcherButton(fixture.nativeElement);

            expect(button.getAttribute('aria-disabled')).toBe('true');
            expect(button.getAttribute('role')).toBe('combobox');
            expect(getSelectElement(fixture).getAttribute('role')).toBeNull();
            await expect(fixture.nativeElement).toHaveNoViolations();
        });

        it('should hand the combobox back to the host when the matcher button is disabled and stay quiet for axe', async () => {
            vi.useRealTimers();
            configureKbqSelectTestingModule([SelectWithDisabledDelegatedButton]);

            const fixture = TestBed.createComponent(SelectWithDisabledDelegatedButton);

            await settle(fixture);

            const host = getSelectElement(fixture);
            const button = matcherButton(fixture.nativeElement);

            expect(comboboxes(fixture.nativeElement)).toEqual([host]);
            expect(button.hasAttribute('disabled')).toBe(true);
            expect(button.getAttribute('role')).toBeNull();
            expect(host.getAttribute('aria-disabled')).toBe('true');
            await expect(fixture.nativeElement).toHaveNoViolations();
        });

        it('should keep a dynamic accessible name on the button', async () => {
            configureKbqSelectTestingModule([SelectWithDynamicDelegatedName]);

            const fixture = TestBed.createComponent(SelectWithDynamicDelegatedName);

            await settle(fixture);

            const button = matcherButton(fixture.nativeElement);

            expect(button.getAttribute('aria-label')).toBe('Add filter');
            expect(button.getAttribute('aria-labelledby')).toBeNull();

            fixture.componentInstance.label.set('Добавить фильтр');
            await settle(fixture);

            expect(button.getAttribute('aria-label')).toBe('Добавить фильтр');

            fixture.componentInstance.label.set(null);
            fixture.componentInstance.labelledBy.set('add-name');
            await settle(fixture);

            expect(button.getAttribute('aria-label')).toBeNull();
            expect(button.getAttribute('aria-labelledby')).toBe('add-name');

            button.click();
            await settle(fixture);

            expect(button.getAttribute('aria-labelledby')).toBe('add-name');
            expect(button.getAttribute('aria-expanded')).toBe('true');
        });

        it('should follow tabIndex and drop focused when the button stops being the trigger', async () => {
            configureKbqSelectTestingModule([SelectWithSwitchableTabIndex]);

            const fixture = TestBed.createComponent(SelectWithSwitchableTabIndex);

            await settle(fixture);

            const host = getSelectElement(fixture);
            const button = matcherButton(fixture.nativeElement);
            const select = fixture.componentInstance.select();

            button.focus();
            await settle(fixture);
            expect(select.focused()).toBe(true);
            expect(comboboxes(fixture.nativeElement)).toEqual([button]);

            fixture.componentInstance.tabIndex.set(0);
            await settle(fixture);

            expect(select.focused()).toBe(false);
            expect(comboboxes(fixture.nativeElement)).toEqual([host]);
            expect(button.getAttribute('role')).toBeNull();
            expect(button.classList.contains('kbq-active')).toBe(true);

            fixture.componentInstance.tabIndex.set(-1);
            await settle(fixture);

            expect(comboboxes(fixture.nativeElement)).toEqual([button]);
            expect(button.classList.contains('kbq-active')).toBe(true);
        });

        it('should publish and drop a trigger button when empty flips under OnPush', async () => {
            configureKbqSelectTestingModule([SelectOnPushWithTrigger]);

            const fixture = TestBed.createComponent(SelectOnPushWithTrigger);

            await settle(fixture);

            const host = getSelectElement(fixture);

            expect(fixture.componentInstance.select().empty()).toBe(true);
            expect(fixture.nativeElement.querySelector('button')).toBeNull();
            expect(comboboxes(fixture.nativeElement)).toEqual([host]);

            fixture.componentInstance.value.set('a');
            await settle(fixture);

            const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

            expect(fixture.componentInstance.select().empty()).toBe(false);
            expect(comboboxes(fixture.nativeElement)).toEqual([button]);
            expect(button.getAttribute('role')).toBe('combobox');

            fixture.componentInstance.value.set(null);
            await settle(fixture);

            expect(fixture.componentInstance.select().empty()).toBe(true);
            expect(fixture.nativeElement.querySelector('button')).toBeNull();
            expect(comboboxes(fixture.nativeElement)).toEqual([host]);

            const focusVia = focusViaSpy();

            fixture.componentInstance.select().focus();
            expect(focusVia).toHaveBeenCalledWith(host, expect.any(String));
        });

        it('should focus the projected button when focus() runs during the first view init', async () => {
            configureKbqSelectTestingModule([SelectFocusDuringInit]);

            const focusVia = focusViaSpy();
            const fixture = TestBed.createComponent(SelectFocusDuringInit);

            await settle(fixture);
            await Promise.resolve();

            expect(focusVia).toHaveBeenCalledWith(matcherButton(fixture.nativeElement), expect.any(String));
            expect(fixture.componentInstance.select().focused()).toBe(true);
        });

        it('should drop delegation when the button is disabled, hidden or removed from the tab order', async () => {
            configureKbqSelectTestingModule([SelectWithToggleableMatcher]);

            const fixture = TestBed.createComponent(SelectWithToggleableMatcher);

            await settle(fixture);

            const host = getSelectElement(fixture);
            const button = matcherButton(fixture.nativeElement);

            expect(comboboxes(fixture.nativeElement)).toEqual([button]);

            fixture.componentInstance.disabled.set(true);
            await settle(fixture);

            expect(comboboxes(fixture.nativeElement)).toEqual([host]);
            expect(button.getAttribute('role')).toBeNull();

            fixture.componentInstance.disabled.set(false);
            await settle(fixture);

            expect(comboboxes(fixture.nativeElement)).toEqual([button]);

            fixture.componentInstance.hidden.set(true);
            await settle(fixture);

            expect(comboboxes(fixture.nativeElement)).toEqual([host]);

            fixture.componentInstance.hidden.set(false);
            fixture.componentInstance.tabIndex.set(-1);
            await settle(fixture);

            expect(comboboxes(fixture.nativeElement)).toEqual([host]);
        });

        it('should not delegate to a button inside a display:none wrapper', async () => {
            configureKbqSelectTestingModule([SelectWithHiddenWrapper]);

            const fixture = TestBed.createComponent(SelectWithHiddenWrapper);

            await settle(fixture);

            expect(comboboxes(fixture.nativeElement)).toEqual([getSelectElement(fixture)]);
            expect(matcherButton(fixture.nativeElement).getAttribute('role')).toBeNull();
        });

        it('should not put combobox on a link with an href', async () => {
            configureKbqSelectTestingModule([SelectWithLinkMatcher]);

            const fixture = TestBed.createComponent(SelectWithLinkMatcher);

            await settle(fixture);

            const link = fixture.nativeElement.querySelector('a') as HTMLAnchorElement;

            expect(comboboxes(fixture.nativeElement)).toEqual([getSelectElement(fixture)]);
            expect(link.getAttribute('role')).toBeNull();
        });

        it('should keep a role binding that does not change when delegation ends', async () => {
            configureKbqSelectTestingModule([SelectWithStableRole]);

            const fixture = TestBed.createComponent(SelectWithStableRole);

            await settle(fixture);

            const button = matcherButton(fixture.nativeElement);

            expect(button.getAttribute('role')).toBe('combobox');

            fixture.componentInstance.tabIndex.set(0);
            await settle(fixture);

            expect(button.getAttribute('role')).toBe('button');
            expect(button.getAttribute('aria-expanded')).toBe('false');
        });

        it('should keep a consumer label that matches the text the bridge already wrote', async () => {
            configureKbqSelectTestingModule([SelectWithSameLabelHandoff]);

            const fixture = TestBed.createComponent(SelectWithSameLabelHandoff);

            await settle(fixture);

            const button = matcherButton(fixture.nativeElement);

            expect(button.getAttribute('aria-label')).toBe('Fallback');

            fixture.componentInstance.label.set('Fallback');
            await settle(fixture);
            fixture.componentInstance.tabIndex.set(0);
            await settle(fixture);

            expect(button.getAttribute('aria-label')).toBe('Fallback');
            expect(button.getAttribute('role')).toBeNull();
        });

        it('should not add the form-field label beside a name the button already has', async () => {
            configureKbqSelectTestingModule([SelectWithNamedButtonInField]);

            const fixture = TestBed.createComponent(SelectWithNamedButtonInField);

            await settle(fixture);

            const button = matcherButton(fixture.nativeElement);

            expect(button.getAttribute('aria-label')).toBe('Custom name');
            expect(button.getAttribute('aria-labelledby')).toBeNull();
        });

        it('should move the form-field description onto the button and keep the consumer id', async () => {
            configureKbqSelectTestingModule([SelectWithDescribedButton]);

            const fixture = TestBed.createComponent(SelectWithDescribedButton);

            await settle(fixture);

            const button = matcherButton(fixture.nativeElement);
            const hint = fixture.nativeElement.querySelector('kbq-hint') as HTMLElement;
            const describedBy = button.getAttribute('aria-describedby')?.split(/\s+/) ?? [];

            expect(describedBy).toContain('extra');
            expect(describedBy).toContain(hint.id);
            expect(getSelectElement(fixture).getAttribute('aria-describedby')).toBeNull();
        });

        it('should release focus when a focused matcher is removed', async () => {
            configureKbqSelectTestingModule([SelectWithRemovableMatcher]);

            const fixture = TestBed.createComponent(SelectWithRemovableMatcher);

            await settle(fixture);

            const button = matcherButton(fixture.nativeElement);

            button.focus();
            await settle(fixture);
            expect(fixture.componentInstance.select().focused()).toBe(true);

            fixture.componentInstance.shown.set(false);
            await settle(fixture);

            expect(fixture.componentInstance.select().focused()).toBe(false);
            expect(fixture.componentInstance.control.touched).toBe(true);
            expect(comboboxes(fixture.nativeElement)).toEqual([getSelectElement(fixture)]);
        });

        it('should leave a consumer kbq-active class in place when the panel closes', async () => {
            configureKbqSelectTestingModule([SelectWithConsumerActive]);

            const fixture = TestBed.createComponent(SelectWithConsumerActive);

            await settle(fixture);

            const button = matcherButton(fixture.nativeElement);

            fixture.componentInstance.select().open();
            await settle(fixture);
            expect(button.classList.contains('kbq-select-delegated-open')).toBe(true);
            expect(button.classList.contains('kbq-active')).toBe(false);

            fixture.componentInstance.active.set(true);
            await settle(fixture);
            fixture.componentInstance.select().close();
            await settle(fixture);

            expect(button.classList.contains('kbq-active')).toBe(true);
            expect(button.classList.contains('kbq-select-delegated-open')).toBe(false);
        });

        it('should let a subclass override of ariaLabelledby name the delegated trigger', async () => {
            configureKbqSelectTestingModule([SelectLabelledbyOverrideHost]);

            const fixture = TestBed.createComponent(SelectLabelledbyOverrideHost);

            fixture.componentInstance.tabIndex.set(-1);
            fixture.componentInstance.delegated.set(true);
            await settle(fixture);

            const host: HTMLElement = fixture.nativeElement.querySelector('select-labelledby-override');
            const button = matcherButton(fixture.nativeElement);
            const listboxProbe: HTMLElement = fixture.nativeElement.querySelector('.labelledby-override-listbox');

            expect(comboboxes(fixture.nativeElement)).toEqual([button]);
            expect(host.getAttribute('aria-labelledby')).toBeNull();
            expect(host.getAttribute('aria-label')).toBeNull();
            expect(button.getAttribute('aria-labelledby')).toBe('heading-id');
            expect(button.getAttribute('aria-label')).toBeNull();
            expect(listboxProbe.getAttribute('aria-labelledby')).toBe('heading-id');
            expect(listboxProbe.getAttribute('aria-label')).toBeNull();

            fixture.componentInstance.select().headingId.set(null);
            fixture.componentInstance.label.set('Name');
            await settle(fixture);

            expect(button.getAttribute('aria-labelledby')).toBeNull();
            expect(button.getAttribute('aria-label')).toBe('Country');
            expect(listboxProbe.getAttribute('aria-labelledby')).toBeNull();
            expect(listboxProbe.getAttribute('aria-label')).toBe('Country');
        });

        it('should inherit the trigger bridge on a subclass with its own component decorator', async () => {
            configureKbqSelectTestingModule([SelectSubclassHost]);

            const fixture = TestBed.createComponent(SelectSubclassHost);

            await settle(fixture);

            const host = fixture.nativeElement.querySelector('select-subclass') as HTMLElement;
            const button = matcherButton(fixture.nativeElement);

            expect(comboboxes(fixture.nativeElement)).toEqual([button]);
            expect(host.getAttribute('role')).toBeNull();
            expect(button.getAttribute('aria-label')).toBe('Subclass');
        });

        it('should not subscribe a caller effect to select signals when focus() runs', async () => {
            configureKbqSelectTestingModule([SelectFocusedFromEffect]);

            const fixture = TestBed.createComponent(SelectFocusedFromEffect);

            await settle(fixture);

            expect(fixture.componentInstance.runs).toBe(1);

            fixture.componentInstance.value.set('a');
            await settle(fixture);
            fixture.componentInstance.value.set(null);
            await settle(fixture);

            expect(fixture.componentInstance.runs).toBe(1);
        });

        it('should drop form-field aria-labelledby when a dynamic button label appears and restore it when cleared', async () => {
            configureKbqSelectTestingModule([SelectWithDynamicNamedButtonInField]);

            const fixture = TestBed.createComponent(SelectWithDynamicNamedButtonInField);

            await settle(fixture);

            const button = matcherButton(fixture.nativeElement);
            const label = fixture.nativeElement.querySelector('.kbq-form-field__label') as HTMLElement;

            expect(button.getAttribute('aria-labelledby')).toBe(label.id);
            expect(button.getAttribute('aria-label')).toBeNull();

            fixture.componentInstance.label.set('Custom name');
            await settle(fixture);

            expect(button.getAttribute('aria-label')).toBe('Custom name');
            expect(button.getAttribute('aria-labelledby')).toBeNull();

            fixture.componentInstance.label.set(null);
            await settle(fixture);

            expect(button.getAttribute('aria-label')).toBeNull();
            expect(button.getAttribute('aria-labelledby')).toBe(label.id);
        });
    });
});

@Component({
    selector: 'select-with-delegated-button',
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        <button id="outside" type="button">Outside</button>
        <kbq-select aria-label="Pick a food" [formControl]="control" [tabIndex]="-1">
            <button kbq-select-matcher type="button">Pick</button>
            <kbq-option value="a">A</kbq-option>
            <kbq-option value="b">B</kbq-option>
            <kbq-select-footer>
                <button class="footer-stay" type="button">Stay</button>
                <button class="footer-leave" type="button" (click)="focusOutside()">Leave</button>
            </kbq-select-footer>
        </kbq-select>
    `
})
class SelectWithDelegatedButton {
    readonly select = viewChild.required(KbqSelect);

    readonly control = new FormControl<string | null>(null);

    focusOutside(): void {
        document.getElementById('outside')?.focus();
    }
}

@Component({
    selector: 'select-with-delegated-button-in-field',
    imports: [KbqFormFieldModule, KbqSelectModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-label>City</kbq-label>
            <kbq-select required [formControl]="control" [tabIndex]="-1">
                <button kbq-select-matcher type="button">City</button>
                <kbq-option value="a">A</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithDelegatedButtonInField {
    readonly control = new FormControl<string | null>(null, Validators.required);
}

@Component({
    selector: 'select-with-named-delegated-button',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Pick a food" [tabIndex]="-1">
            <button kbq-select-matcher type="button" aria-label="Custom name">Pick</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithNamedDelegatedButton {}

@Component({
    selector: 'select-with-delegated-labelledby',
    imports: [KbqSelectModule],
    template: `
        <span id="external-select-label">External name</span>
        <kbq-select placeholder="Country" [aria-labelledby]="labelledBy()" [tabIndex]="-1">
            <button kbq-select-matcher type="button">Pick</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithDelegatedLabelledby {
    readonly labelledBy = signal<string | null | undefined>('external-select-label');
}

@Component({
    selector: 'select-with-plain-matcher',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Plain matcher" [tabIndex]="-1">
            <kbq-select-matcher>Not a tab stop</kbq-select-matcher>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithPlainMatcher {}

@Component({
    selector: 'select-with-container-trigger',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Container" value="a" [tabIndex]="-1">
            <ng-container kbq-select-trigger>Projected</ng-container>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithContainerTrigger {}

@Component({
    selector: 'select-with-hidden-trigger',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Hidden trigger" [tabIndex]="-1">
            <button kbq-select-trigger type="button">Hidden</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithHiddenTrigger {
    readonly select = viewChild.required(KbqSelect);
}

@Component({
    selector: 'select-with-empty-projection',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Empty" [tabIndex]="-1" />
    `
})
class SelectWithEmptyProjection {}

@Component({
    selector: 'select-with-disabled-delegated-button',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Disabled both" disabled [tabIndex]="-1">
            <button kbq-select-matcher type="button" disabled>Pick</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithDisabledDelegatedButton {}

@Component({
    selector: 'select-with-dynamic-delegated-name',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Fallback" [tabIndex]="-1">
            <button kbq-select-matcher type="button" [attr.aria-label]="label()" [attr.aria-labelledby]="labelledBy()">
                Pick
            </button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithDynamicDelegatedName {
    readonly label = signal<string | null>('Add filter');
    readonly labelledBy = signal<string | null>(null);
}

@Component({
    selector: 'select-with-switchable-tab-index',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Switch" [tabIndex]="tabIndex()">
            <button kbq-select-matcher class="kbq-active" type="button">Pick</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithSwitchableTabIndex {
    readonly select = viewChild.required(KbqSelect);

    readonly tabIndex = signal(-1);
}

@Component({
    selector: 'select-on-push-with-trigger',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="On push" [tabIndex]="-1" [value]="value()">
            <button kbq-select-trigger type="button">Shown</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class SelectOnPushWithTrigger {
    readonly select = viewChild.required(KbqSelect);

    readonly value = signal<string | null>(null);
}

@Component({
    selector: 'select-focus-during-init',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Early focus" [tabIndex]="-1">
            <button kbq-select-matcher type="button">Pick</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectFocusDuringInit implements AfterViewInit {
    readonly select = viewChild.required(KbqSelect);

    ngAfterViewInit(): void {
        this.select().focus();
    }
}

@Component({
    selector: 'select-with-toggleable-matcher',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Toggle" [tabIndex]="-1">
            <button
                kbq-select-matcher
                type="button"
                [disabled]="disabled()"
                [hidden]="hidden()"
                [attr.tabindex]="tabIndex()"
            >
                Pick
            </button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithToggleableMatcher {
    readonly disabled = signal(false);
    readonly hidden = signal(false);
    readonly tabIndex = signal<number | null>(null);
}

@Component({
    selector: 'select-with-hidden-wrapper',
    imports: [KbqSelectModule],
    template: `
        <div style="display: none">
            <kbq-select aria-label="Hidden wrap" [tabIndex]="-1">
                <button kbq-select-matcher type="button">Pick</button>
                <kbq-option value="a">A</kbq-option>
            </kbq-select>
        </div>
    `
})
class SelectWithHiddenWrapper {}

@Component({
    selector: 'select-with-link-matcher',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Link" [tabIndex]="-1">
            <a kbq-select-matcher href="#pick">Pick</a>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithLinkMatcher {}

@Component({
    selector: 'select-with-stable-role',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Role" [tabIndex]="tabIndex()">
            <button kbq-select-matcher type="button" [attr.role]="'button'" [attr.aria-expanded]="'false'">Pick</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithStableRole {
    readonly tabIndex = signal(-1);
}

@Component({
    selector: 'select-with-same-label-handoff',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Fallback" [tabIndex]="tabIndex()">
            <button kbq-select-matcher type="button" [attr.aria-label]="label()">Pick</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithSameLabelHandoff {
    readonly label = signal<string | null>(null);
    readonly tabIndex = signal(-1);
}

@Component({
    selector: 'select-with-named-button-in-field',
    imports: [KbqFormFieldModule, KbqSelectModule],
    template: `
        <kbq-form-field>
            <kbq-label>City</kbq-label>
            <kbq-select [tabIndex]="-1">
                <button kbq-select-matcher type="button" aria-label="Custom name">City</button>
                <kbq-option value="a">A</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithNamedButtonInField {}

@Component({
    selector: 'select-with-described-button',
    imports: [KbqFormFieldModule, KbqSelectModule],
    template: `
        <kbq-form-field>
            <kbq-label>City</kbq-label>
            <kbq-select [tabIndex]="-1">
                <button kbq-select-matcher type="button" aria-describedby="extra">City</button>
                <kbq-option value="a">A</kbq-option>
            </kbq-select>
            <kbq-hint>Help</kbq-hint>
        </kbq-form-field>
    `
})
class SelectWithDescribedButton {}

@Component({
    selector: 'select-with-removable-matcher',
    imports: [KbqSelectModule, ReactiveFormsModule],
    template: `
        <kbq-select aria-label="Remove" [formControl]="control" [tabIndex]="-1">
            @if (shown()) {
                <button kbq-select-matcher type="button">Pick</button>
            }
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithRemovableMatcher {
    readonly select = viewChild.required(KbqSelect);

    readonly control = new FormControl<string | null>(null);
    readonly shown = signal(true);
}

@Component({
    selector: 'select-with-consumer-active',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Active" [tabIndex]="-1">
            <button kbq-select-matcher type="button" [class.kbq-active]="active()">Pick</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectWithConsumerActive {
    readonly select = viewChild.required(KbqSelect);

    readonly active = signal(false);
}

@Component({
    selector: 'select-subclass',
    template: `
        <div #trigger class="kbq-select__trigger">
            <ng-content select="kbq-select-matcher, [kbq-select-matcher]" />
        </div>
    `,
    providers: [KbqSelectHiddenItemsMeasurer],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class SelectSubclass extends KbqSelect {}

@Component({
    selector: 'select-labelledby-override',
    template: `
        <div #trigger class="kbq-select__trigger">
            <ng-content select="kbq-select-matcher, [kbq-select-matcher]" />
        </div>
        <div
            class="labelledby-override-listbox"
            role="listbox"
            [attr.aria-labelledby]="ariaLabelledby"
            [attr.aria-label]="resolvedAriaLabel"
        ></div>
    `,
    providers: [
        { provide: KbqFormFieldControl, useExisting: SelectLabelledbyOverride },
        KbqSelectHiddenItemsMeasurer
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class SelectLabelledbyOverride extends KbqSelect {
    /** Replaces the base name so the test can prove every surface follows this getter. */
    readonly headingId = signal<string | null>('heading-id');

    protected override get ariaLabelledby(): string | null {
        return this.headingId();
    }
}

@Component({
    selector: 'select-labelledby-override-host',
    imports: [KbqFormFieldModule, KbqSelectModule, SelectLabelledbyOverride],
    template: `
        <kbq-form-field>
            @if (label()) {
                <kbq-label>{{ label() }}</kbq-label>
            }
            <select-labelledby-override placeholder="Country" [aria-label]="ariaLabel()" [tabIndex]="tabIndex()">
                @if (delegated()) {
                    <button kbq-select-matcher type="button">Pick</button>
                }
                <kbq-option value="ru">Russia</kbq-option>
            </select-labelledby-override>
        </kbq-form-field>
    `
})
class SelectLabelledbyOverrideHost {
    readonly select = viewChild.required(SelectLabelledbyOverride);

    readonly label = signal<string | null>(null);
    readonly ariaLabel = signal<string | null>(null);
    readonly tabIndex = signal(0);
    readonly delegated = signal(false);
}

@Component({
    selector: 'select-subclass-host',
    imports: [KbqSelectModule, SelectSubclass],
    template: `
        <select-subclass aria-label="Subclass" [tabIndex]="-1">
            <button kbq-select-matcher type="button">Pick</button>
        </select-subclass>
    `
})
class SelectSubclassHost {}

@Component({
    selector: 'select-focused-from-effect',
    imports: [KbqSelectModule],
    template: `
        <kbq-select aria-label="Effect focus" [tabIndex]="-1" [value]="value()">
            <button kbq-select-trigger type="button">Shown</button>
            <kbq-option value="a">A</kbq-option>
        </kbq-select>
    `
})
class SelectFocusedFromEffect {
    readonly select = viewChild.required(KbqSelect);

    readonly value = signal<string | null>(null);
    runs = 0;

    constructor() {
        effect(() => {
            this.runs++;
            this.select().focus();
        });
    }
}

@Component({
    selector: 'select-with-dynamic-named-button-in-field',
    imports: [KbqFormFieldModule, KbqSelectModule],
    template: `
        <kbq-form-field>
            <kbq-label>City</kbq-label>
            <kbq-select [tabIndex]="-1">
                <button kbq-select-matcher type="button" [attr.aria-label]="label()">City</button>
                <kbq-option value="a">A</kbq-option>
            </kbq-select>
        </kbq-form-field>
    `
})
class SelectWithDynamicNamedButtonInField {
    readonly label = signal<string | null>(null);
}

@Component({
    selector: 'select-with-test-id-prefix',
    imports: [KbqSelectModule, KbqTestIdPrefix],
    template: `
        <kbq-select [kbqTestIdPrefix]="prefix()">
            <kbq-option value="one">One</kbq-option>
        </kbq-select>
    `
})
class SelectWithTestIdPrefix {
    readonly prefix = signal('orders');
}

describe('KbqSelect test ids', () => {
    it('applies the host prefix to the trigger and to the overlay panel', () => {
        const fixture = TestBed.createComponent(SelectWithTestIdPrefix);
        const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

        fixture.detectChanges();

        const trigger = fixture.nativeElement.querySelector('[data-testid="orders-select-trigger"]') as HTMLElement;

        expect(trigger).not.toBeNull();

        trigger.click();
        fixture.detectChanges();

        expect(overlayContainer.querySelector('[data-testid="orders-select-panel"]')).not.toBeNull();
        expect(overlayContainer.querySelector('[data-testid="kbq-select-panel"]')).toBeNull();
    });
});
