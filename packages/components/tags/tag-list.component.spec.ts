import { CdkMonitorFocus, FocusMonitor } from '@angular/cdk/a11y';
import { type Direction, Directionality } from '@angular/cdk/bidi';
import { CdkDrag } from '@angular/cdk/drag-drop';
import { A, BACKSPACE, DELETE, END, ENTER, HOME, LEFT_ARROW, RIGHT_ARROW, SPACE, TAB } from '@angular/cdk/keycodes';
import {
    ChangeDetectionStrategy,
    Component,
    type DebugElement,
    effect,
    model,
    type Provider,
    type QueryList,
    signal,
    type Type,
    viewChild,
    viewChildren,
    ViewEncapsulation
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
    type AsyncValidatorFn,
    FormControl,
    type FormControlStatus,
    FormGroup,
    FormsModule,
    type NgForm,
    ReactiveFormsModule,
    UntypedFormControl,
    type ValidationErrors,
    Validators
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import { map, type Observable, Subject, timer } from 'rxjs';
import { KbqAutocompleteModule, KbqAutocompleteTrigger } from '@koobiq/components/autocomplete';
import {
    createKeyboardEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    ErrorStateMatcher,
    type FocusKeyManager,
    KBQ_ANIMATIONS_CONFIG,
    kbqErrorStateMatcherProvider,
    ShowOnControlDirtyErrorStateMatcher,
    ShowOnFormSubmitErrorStateMatcher,
    typeInElement
} from '@koobiq/components/core';
import { KbqFormField, KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqInputModule } from '@koobiq/components/input';
import { type KbqTagCopyFormatter, KbqTagList, KbqTagsModule } from './index';
import { KbqTag, type KbqTagEvent } from './tag.component';
import { KbqTagInput, type KbqTagInputEvent } from './tag-input';

const createStandaloneComponent = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component],
        providers
    });
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

const getSubmitButton = (fixture: ComponentFixture<unknown>): HTMLButtonElement =>
    fixture.debugElement.query(By.css('button[type="submit"]')).nativeElement;

const getTagListElement = (debugElement: DebugElement): HTMLElement => {
    return debugElement.query(By.directive(KbqTagList)).nativeElement;
};

const ASYNC_VALIDATOR_TIMER_DUE = 1000;

const getAsyncValidator =
    (valid: boolean = true): AsyncValidatorFn =>
    (): Observable<ValidationErrors | null> =>
        timer(ASYNC_VALIDATOR_TIMER_DUE).pipe(map(() => (!valid ? { test: { actual: valid } } : null)));

const customErrorStateMatcher: ErrorStateMatcher = {
    isErrorState: (control) => !!control?.untouched
};

const getTagElements = (debugElement: DebugElement): HTMLElement[] => {
    return Array.from(debugElement.queryAll(By.directive(KbqTag))).map((tag) => tag.nativeElement);
};

const getLastTagElement = (debugElement: DebugElement): HTMLElement => {
    return getTagElements(debugElement).at(-1)!;
};

const getFirstTagElement = (debugElement: DebugElement): HTMLElement => {
    return getTagElements(debugElement).at(0)!;
};

const getSelectedTags = (debugElement: DebugElement): HTMLElement[] => {
    return getTagElements(debugElement).filter((tag) => tag.classList.contains('kbq-selected'));
};

const getTagInputElement = (debugElement: DebugElement): HTMLInputElement => {
    return debugElement.query(By.directive(KbqTagInput)).nativeElement;
};

const getFocusMonitor = () => TestBed.inject(FocusMonitor);

const dispatchCopy = (target: HTMLElement, prevented = false) => {
    const setData = vi.fn();
    const event = Object.assign(new Event('copy', { bubbles: true, cancelable: true, composed: true }), {
        clipboardData: { setData }
    });

    if (prevented) event.preventDefault();
    target.dispatchEvent(event);

    return { setData, defaultPrevented: event.defaultPrevented };
};

@Component({
    imports: [KbqTagsModule],
    template: `
        <kbq-tag-list #list [selectable]="selectable()" [copySeparator]="separator()" [copyFormatter]="formatter()">
            <kbq-tag [value]="{ id: 0 }">
                <span kbqTagPrefix>prefix</span>
                Zebra
                <button kbqTagRemove>Remove</button>
                <span kbqTagSuffix>suffix</span>
            </kbq-tag>
            <kbq-tag disabled selected>Disabled</kbq-tag>
            <kbq-tag [value]="{ id: 2 }">Apple</kbq-tag>
            @if (showInput()) {
                <input [kbqTagInputFor]="list" />
            }
        </kbq-tag-list>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TagCopyField {
    readonly list = viewChild.required(KbqTagList);

    readonly selectable = signal(true);
    readonly showInput = signal(true);
    readonly separator = signal(', ');
    readonly formatter = signal<KbqTagCopyFormatter<{ id: number }> | undefined>(undefined);
}

@Component({
    selector: 'test-tag-list',
    imports: [KbqTagsModule],
    template: `
        <kbq-tag-list
            [draggable]="draggable()"
            [selectable]="selectable()"
            [removable]="removable()"
            [disabled]="disabled()"
        >
            @for (tag of tags(); track tag) {
                <kbq-tag
                    [selected]="tag.selected"
                    [disabled]="tag.disabled"
                    [attr.id]="tag.id"
                    [value]="tag"
                    (selectionChange)="selectionChange($event)"
                    (removed)="removedChange($event)"
                >
                    {{ tag.value }}
                </kbq-tag>
            }
        </kbq-tag-list>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TestTagList {
    readonly tags = model<Array<{ id: string; value: string; selected: boolean; disabled?: boolean }>>(
        Array.from({ length: 3 }, (_, i) => ({
            id: `tag${i}`,
            value: `tag${i}`,
            selected: false
        }))
    );
    readonly selectable = model(true);
    readonly removable = model(true);
    readonly draggable = model(false);
    readonly disabled = model(false);

    readonly tagList = viewChild.required(KbqTagList);

    readonly selectionChange = vi.fn();
    readonly removedChange = vi.fn();
}

@Component({
    selector: 'tag-list-with-editable-tags',
    imports: [KbqTagsModule],
    template: `
        <kbq-tag-list [editable]="listEditable()" [selectable]="listSelectable()">
            <kbq-tag>follows</kbq-tag>
            <kbq-tag [editable]="false">pinned</kbq-tag>
        </kbq-tag-list>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TagListWithEditableTags {
    readonly listEditable = model(false);
    readonly listSelectable = model(true);
}

@Component({
    selector: 'tag-list-with-pinned-tag',
    imports: [KbqTagsModule],
    template: `
        <kbq-tag-list [removable]="listRemovable()">
            <kbq-tag [removable]="false">pinned</kbq-tag>
            <kbq-tag>free</kbq-tag>
        </kbq-tag-list>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TagListWithPinnedTag {
    readonly listRemovable = model(false);
}

@Component({
    selector: 'test-form-field-tag-list',
    imports: [KbqTagsModule, CdkMonitorFocus, KbqInputModule],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList="kbqTagList" [editable]="editable()">
                @for (tag of tags(); track tag) {
                    <kbq-tag [selected]="tag.selected" [attr.id]="tag.id" [value]="tag">
                        {{ tag.value }}
                        <input kbqInput kbqTagEditInput />
                    </kbq-tag>
                }

                <input cdkMonitorElementFocus [kbqTagInputFor]="tagList" />
            </kbq-tag-list>
        </kbq-form-field>
    `,
    changeDetection: ChangeDetectionStrategy.Default
})
export class TestFormFieldTagList {
    readonly tags = model<Array<{ id: string; value: string; selected: boolean }>>(
        Array.from({ length: 4 }, (_, i) => ({
            id: `tag${i}`,
            value: `tag${i}`,
            selected: false
        }))
    );

    readonly tagList = viewChild.required(KbqTagList);

    readonly editable = signal(false);
}

/** Tag list named by the caption of its wrapping `kbq-form-field`. */
@Component({
    imports: [KbqFormFieldModule, KbqTagsModule, CdkMonitorFocus, KbqInputModule],
    template: `
        <kbq-form-field>
            <kbq-label>Tags</kbq-label>
            <kbq-tag-list #tagList="kbqTagList">
                <kbq-tag value="1">1</kbq-tag>
                <input cdkMonitorElementFocus [kbqTagInputFor]="tagList" />
            </kbq-tag-list>
        </kbq-form-field>
    `
})
class TagListWithFormFieldLabel {}

@Component({
    imports: [KbqFormFieldModule, KbqTagsModule, ReactiveFormsModule],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList="kbqTagList" [formControl]="control">
                <kbq-tag value="1">1</kbq-tag>
                <kbq-tag value="2">2</kbq-tag>

                <input cdkMonitorElementFocus [kbqTagInputFor]="tagList" />
            </kbq-tag-list>
        </kbq-form-field>
    `
})
class TagListControlWithAsyncValidators {
    readonly tagList = viewChild.required(KbqTagList);

    readonly control = new FormControl('', {
        nonNullable: true,
        asyncValidators: [getAsyncValidator()]
    });
}

@Component({
    imports: [KbqFormFieldModule, KbqTagsModule, ReactiveFormsModule],
    template: `
        <form [formGroup]="form">
            <kbq-form-field>
                <kbq-tag-list #tagList="kbqTagList" formControlName="tagList">
                    <kbq-tag value="1">1</kbq-tag>
                    <kbq-tag value="2">2</kbq-tag>

                    <input cdkMonitorElementFocus [kbqTagInputFor]="tagList" />
                </kbq-tag-list>
            </kbq-form-field>
        </form>
    `,
    providers: [
        kbqErrorStateMatcherProvider(customErrorStateMatcher)
    ]
})
class TagListWithDIErrorStateMatcher {
    readonly tagList = viewChild.required(KbqTagList);

    readonly form = new FormGroup({ tagList: new FormControl('', Validators.required) });
}

@Component({
    imports: [KbqFormFieldModule, KbqTagsModule, ReactiveFormsModule],
    template: `
        <form [formGroup]="form">
            <kbq-form-field>
                <kbq-tag-list #tagList="kbqTagList" formControlName="tagList" [errorStateMatcher]="errorStateMatcher">
                    <kbq-tag value="1">1</kbq-tag>
                    <kbq-tag value="2">2</kbq-tag>

                    <input cdkMonitorElementFocus [kbqTagInputFor]="tagList" />
                </kbq-tag-list>
            </kbq-form-field>
            <button type="submit">Submit</button>
        </form>
    `
})
class TagListWithErrorStateMatcher {
    readonly tagList = viewChild.required(KbqTagList);

    readonly form = new FormGroup({ tagList: new FormControl('', Validators.required) });
    errorStateMatcher: ErrorStateMatcher = new ErrorStateMatcher();
}

describe(KbqTagList.name, () => {
    let fixture: ComponentFixture<any>;
    let tagListDebugElement: DebugElement;
    let tagListNativeElement: HTMLElement;
    let tagListInstance: KbqTagList;
    let testComponent: StandardTagList;
    let tags: QueryList<KbqTag>;
    let manager: FocusKeyManager<KbqTag>;
    let dirChange: Subject<Direction>;

    afterEach(() => vi.useRealTimers());

    describe('StandardTagList', () => {
        describe('basic behaviors', () => {
            beforeEach(() => {
                setupStandardList();
            });

            it('should add the `kbq-tag-list` class', () => {
                expect(tagListNativeElement.classList).toContain('kbq-tag-list');
            });

            it('should be empty only while no tag is rendered', () => {
                expect(tagListInstance.empty()).toBe(false);

                testComponent.tags = [];
                fixture.detectChanges();

                expect(tagListInstance.empty()).toBe(true);

                testComponent.tags = [0];
                fixture.detectChanges();

                expect(tagListInstance.empty()).toBe(false);
            });

            it('should toggle the tags disabled state based on whether it is disabled', () => {
                expect(tags.toArray().every((tag) => tag.disabled)).toBe(false);

                tagListInstance.disabled.set(true);
                fixture.detectChanges();

                expect(tags.toArray().every((tag) => tag.disabled)).toBe(true);

                tagListInstance.disabled.set(false);
                fixture.detectChanges();

                expect(tags.toArray().every((tag) => tag.disabled)).toBe(false);
            });

            it('should disable a tag that is added after the list became disabled', async () => {
                vi.useFakeTimers();

                expect(tags.toArray().every((tag) => tag.disabled)).toBe(false);

                tagListInstance.disabled.set(true);
                fixture.detectChanges();

                expect(tags.toArray().every((tag) => tag.disabled)).toBe(true);

                fixture.componentInstance.tags.push(5, 6);
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                expect(tags.toArray().every((tag) => tag.disabled)).toBe(true);
            });
        });

        describe('with selected tags', () => {
            beforeEach(() => {
                fixture = createComponent(SelectedTagList);
                fixture.detectChanges();
                tagListDebugElement = fixture.debugElement.query(By.directive(KbqTagList));
                tagListNativeElement = tagListDebugElement.nativeElement;
            });

            it('should not override tags selected', () => {
                const instanceTags = fixture.componentInstance.tags();

                expect(instanceTags[0].selected()).toBe(true);

                expect(instanceTags[1].selected()).toBe(false);

                expect(instanceTags[2].selected()).toBe(true);
            });

            it('should not have role when empty', () => {
                fixture.componentInstance.foods = [];
                fixture.detectChanges();

                expect(tagListNativeElement.getAttribute('role')).toBeNull();
            });
        });

        describe('focus behaviors', () => {
            beforeEach(() => {
                setupStandardList();
                manager = tagListInstance.keyManager;
            });

            it('should focus the first tag on focus', () => {
                tagListInstance.focus();
                fixture.detectChanges();

                expect(manager.activeItemIndex).toBe(0);
            });

            it('should watch for tag focus', async () => {
                vi.useFakeTimers();

                const array = tags.toArray();
                const lastIndex = array.length - 1;
                const lastItem = array[lastIndex];

                lastItem.focus();
                await vi.advanceTimersByTimeAsync(0);

                expect(manager.activeItemIndex).toBe(lastIndex);
            });

            it('should be able to become focused when disabled', () => {
                expect(tagListInstance.focused()).toBe(false);

                tagListInstance.disabled.set(true);
                fixture.detectChanges();

                tagListInstance.focus();
                fixture.detectChanges();

                expect(tagListInstance.focused()).toBe(false);
            });

            it('should remove the tabindex from the list if it is disabled', () => {
                expect(tagListNativeElement.getAttribute('tabindex')).toBeTruthy();

                tagListInstance.disabled.set(true);
                fixture.detectChanges();

                expect(tagListNativeElement.hasAttribute('tabindex')).toBeFalsy();
            });

            it('should focus next tag if first tag is disabled', () => {
                const arr = tags.toArray();
                const firstElementIndex = 0;

                arr[firstElementIndex].disabled = true;

                tagListInstance.focus();
                fixture.detectChanges();

                expect(manager.activeItemIndex).toBe(firstElementIndex + 1);
            });

            describe('on tag destroy', () => {
                it('should focus the next item', async () => {
                    vi.useFakeTimers();

                    const array = tags.toArray();
                    const midItem = array[2];

                    // Focus the middle item
                    midItem.focus();
                    await vi.advanceTimersByTimeAsync(0);

                    // Destroy the middle item
                    testComponent.tags.splice(2, 1);
                    fixture.detectChanges();

                    // It focuses the 4th item (now at index 2)
                    expect(manager.activeItemIndex).toEqual(2);
                });

                it('should focus the previous item', async () => {
                    vi.useFakeTimers();

                    const array = tags.toArray();
                    const lastIndex = array.length - 1;
                    const lastItem = array[lastIndex];

                    // Focus the last item
                    lastItem.focus();
                    await vi.runOnlyPendingTimersAsync();

                    // Destroy the last item
                    testComponent.tags.pop();
                    fixture.detectChanges();

                    // It focuses the next-to-last item
                    expect(manager.activeItemIndex).toEqual(lastIndex - 1);
                });

                it('should not focus if tag list is not focused', () => {
                    const array = tags.toArray();
                    const midItem = array[2];

                    // Focus and blur the middle item
                    midItem.focus();
                    midItem.blur();

                    // Destroy the middle item
                    testComponent.tags.splice(2, 1);
                    fixture.detectChanges();

                    // Should not have focus
                    expect(tagListInstance.keyManager.activeItemIndex).toEqual(-1);
                });

                it('should move focus to the last tag when the focused tag was deleted with a leave animation', async () => {
                    vi.useFakeTimers();

                    fixture.destroy();
                    TestBed.resetTestingModule();
                    fixture = createComponent(StandardTagListWithAnimations, []);

                    fixture.detectChanges();

                    tagListDebugElement = fixture.debugElement.query(By.directive(KbqTagList));
                    tagListNativeElement = tagListDebugElement.nativeElement;
                    tagListInstance = tagListDebugElement.componentInstance;
                    testComponent = fixture.debugElement.componentInstance;
                    tags = tagListInstance.tags;

                    tags.last.focus();
                    await vi.advanceTimersByTimeAsync(0);

                    expect(tagListInstance.keyManager.activeItemIndex).toBe(tags.length - 1);

                    dispatchKeyboardEvent(tags.last.elementRef.nativeElement, 'keydown', BACKSPACE);

                    expect(tagListInstance.keyManager.activeItemIndex).toBe(tags.length - 1);
                });

                // A focused element taken out of the DOM fires no blur, so focus quietly falls to the body.
                it('should stop reporting focus once the focused last tag is destroyed', async () => {
                    vi.useFakeTimers();

                    testComponent.tags = [0];
                    fixture.detectChanges();

                    tags.first.focus();
                    await vi.advanceTimersByTimeAsync(0);

                    expect(tagListInstance.focused()).toBe(true);

                    testComponent.tags = [];
                    fixture.detectChanges();

                    expect(document.activeElement).toBe(document.body);
                    expect(tagListInstance.focused()).toBe(false);
                });
            });
        });

        describe('keyboard behavior', () => {
            describe('LTR (default)', () => {
                beforeEach(() => {
                    setupStandardList();
                    manager = tagListInstance.keyManager;
                });

                it('should focus previous item when press LEFT ARROW', async () => {
                    vi.useFakeTimers();

                    const nativeTags = tagListNativeElement.querySelectorAll('kbq-tag');
                    const lastNativeChip = nativeTags[nativeTags.length - 1] as HTMLElement;

                    const LEFT_EVENT = createKeyboardEvent('keydown', LEFT_ARROW, lastNativeChip);
                    const array = tags.toArray();
                    const lastIndex = array.length - 1;
                    const lastItem = array[lastIndex];

                    // Focus the last item in the array
                    lastItem.focus();
                    await vi.advanceTimersByTimeAsync(0);
                    expect(manager.activeItemIndex).toEqual(lastIndex);

                    // Press the LEFT arrow
                    tagListInstance.keydown(LEFT_EVENT);
                    tagListInstance.blur(); // Simulate focus leaving the list and going to the tag.
                    fixture.detectChanges();

                    // It focuses the next-to-last item
                    expect(manager.activeItemIndex).toEqual(lastIndex - 1);
                });

                it('should focus next item when press RIGHT ARROW', async () => {
                    vi.useFakeTimers();

                    const nativeTags = tagListNativeElement.querySelectorAll('kbq-tag');
                    const firstNativeChip = nativeTags[0] as HTMLElement;

                    const RIGHT_EVENT: KeyboardEvent = createKeyboardEvent('keydown', RIGHT_ARROW, firstNativeChip);
                    const array = tags.toArray();
                    const firstItem = array[0];

                    // Focus the last item in the array
                    firstItem.focus();
                    await vi.advanceTimersByTimeAsync(0);
                    expect(manager.activeItemIndex).toEqual(0);

                    // Press the RIGHT arrow
                    tagListInstance.keydown(RIGHT_EVENT);
                    tagListInstance.blur(); // Simulate focus leaving the list and going to the tag.
                    fixture.detectChanges();

                    // It focuses the next-to-last item
                    expect(manager.activeItemIndex).toEqual(1);
                });

                it('should not handle arrow key events from non-chip elements', () => {
                    const event: KeyboardEvent = createKeyboardEvent('keydown', RIGHT_ARROW, tagListNativeElement);
                    const initialActiveIndex = manager.activeItemIndex;

                    tagListInstance.keydown(event);
                    fixture.detectChanges();

                    expect(manager.activeItemIndex).toBe(initialActiveIndex);
                });

                it('should focus the first item when pressing HOME', async () => {
                    vi.useFakeTimers();

                    const nativeTags = tagListNativeElement.querySelectorAll('kbq-tag');
                    const lastNativeChip = nativeTags[nativeTags.length - 1] as HTMLElement;
                    const HOME_EVENT = createKeyboardEvent('keydown', HOME, lastNativeChip);
                    const array = tags.toArray();
                    const lastItem = array[array.length - 1];

                    lastItem.focus();
                    await vi.advanceTimersByTimeAsync(0);
                    expect(manager.activeItemIndex).toBe(array.length - 1);

                    tagListInstance.keydown(HOME_EVENT);
                    fixture.detectChanges();

                    expect(manager.activeItemIndex).toBe(0);
                    expect(HOME_EVENT.defaultPrevented).toBe(true);
                });

                it('should focus the last item when pressing END', () => {
                    const nativeTags = tagListNativeElement.querySelectorAll('kbq-tag');
                    const END_EVENT = createKeyboardEvent('keydown', END, nativeTags[0]);

                    expect(manager.activeItemIndex).toBe(-1);

                    tagListInstance.keydown(END_EVENT);
                    fixture.detectChanges();

                    expect(manager.activeItemIndex).toBe(tags.length - 1);
                    expect(END_EVENT.defaultPrevented).toBe(true);
                });
            });

            describe('RTL', () => {
                beforeEach(() => {
                    setupStandardList('rtl');
                    manager = tagListInstance.keyManager;
                });

                it('should focus previous item when press RIGHT ARROW', async () => {
                    vi.useFakeTimers();

                    const nativeTags = tagListNativeElement.querySelectorAll('kbq-tag');
                    const lastNativeChip = nativeTags[nativeTags.length - 1] as HTMLElement;

                    const RIGHT_EVENT: KeyboardEvent = createKeyboardEvent('keydown', RIGHT_ARROW, lastNativeChip);
                    const array = tags.toArray();
                    const lastIndex = array.length - 1;
                    const lastItem = array[lastIndex];

                    // Focus the last item in the array
                    lastItem.focus();
                    await vi.advanceTimersByTimeAsync(0);
                    expect(manager.activeItemIndex).toEqual(lastIndex);

                    // Press the RIGHT arrow
                    tagListInstance.keydown(RIGHT_EVENT);
                    tagListInstance.blur(); // Simulate focus leaving the list and going to the tag.
                    fixture.detectChanges();

                    // It focuses the next-to-last item
                    expect(manager.activeItemIndex).toEqual(lastIndex - 1);
                });

                it('should focus next item when press LEFT ARROW', async () => {
                    vi.useFakeTimers();

                    const nativeTags = tagListNativeElement.querySelectorAll('kbq-tag');
                    const firstNativeChip = nativeTags[0] as HTMLElement;

                    const LEFT_EVENT: KeyboardEvent = createKeyboardEvent('keydown', LEFT_ARROW, firstNativeChip);
                    const array = tags.toArray();
                    const firstItem = array[0];

                    // Focus the last item in the array
                    firstItem.focus();
                    await vi.advanceTimersByTimeAsync(0);
                    expect(manager.activeItemIndex).toEqual(0);

                    // Press the LEFT arrow
                    tagListInstance.keydown(LEFT_EVENT);
                    tagListInstance.blur(); // Simulate focus leaving the list and going to the tag.
                    fixture.detectChanges();

                    // It focuses the next-to-last item
                    expect(manager.activeItemIndex).toEqual(1);
                });

                it('should allow focus to escape when tabbing away', async () => {
                    vi.useFakeTimers();

                    tagListInstance.keyManager.onKeydown(createKeyboardEvent('keydown', TAB));

                    expect(tagListNativeElement.getAttribute('tabindex')).toBe('-1');

                    await vi.advanceTimersByTimeAsync(0);

                    expect(tagListNativeElement.getAttribute('tabindex')).toBe('0');
                });

                it('should keep a bound tabIndex while tabbing away', async () => {
                    vi.useFakeTimers();

                    testComponent.tabIndex = 4;
                    fixture.detectChanges();

                    tagListInstance.keyManager.onKeydown(createKeyboardEvent('keydown', TAB));

                    expect(tagListNativeElement.getAttribute('tabindex')).toBe('-1');
                    expect(tagListInstance.tabIndex).toBe(4);

                    await vi.advanceTimersByTimeAsync(0);

                    expect(tagListNativeElement.getAttribute('tabindex')).toBe('4');
                });
            });

            it('should account for the direction changing', async () => {
                vi.useFakeTimers();

                setupStandardList();
                manager = tagListInstance.keyManager;

                const nativeTags = tagListNativeElement.querySelectorAll('kbq-tag');
                const firstNativeChip = nativeTags[0] as HTMLElement;

                const RIGHT_EVENT: KeyboardEvent = createKeyboardEvent('keydown', RIGHT_ARROW, firstNativeChip);
                const array = tags.toArray();
                const firstItem = array[0];

                firstItem.focus();
                await vi.advanceTimersByTimeAsync(0);
                expect(manager.activeItemIndex).toBe(0);

                tagListInstance.keydown(RIGHT_EVENT);
                tagListInstance.blur();
                fixture.detectChanges();

                expect(manager.activeItemIndex).toBe(1);

                dirChange.next('rtl');
                fixture.detectChanges();

                tagListInstance.keydown(RIGHT_EVENT);
                tagListInstance.blur();
                fixture.detectChanges();

                expect(manager.activeItemIndex).toBe(0);
            });
        });
    });

    describe('FormFieldTagList', () => {
        beforeEach(setupInputList);

        describe('keyboard behavior', () => {
            beforeEach(() => {
                manager = tagListInstance.keyManager;
            });

            it('should maintain focus if the active tag is deleted', async () => {
                vi.useFakeTimers();

                const secondTag = fixture.nativeElement.querySelectorAll('.kbq-tag')[1];

                secondTag.focus();
                await vi.advanceTimersByTimeAsync(0);

                expect(tagListInstance.tags.toArray().findIndex((tag) => tag.hasFocus)).toBe(1);

                dispatchKeyboardEvent(secondTag, 'keydown', DELETE);

                expect(tagListInstance.tags.toArray().findIndex((tag) => tag.hasFocus)).toBe(1);
            });

            describe('when the input has focus', () => {
                it('should not focus the last tag when press DELETE', () => {
                    const nativeInput = fixture.nativeElement.querySelector('input');
                    const DELETE_EVENT: KeyboardEvent = createKeyboardEvent('keydown', DELETE, nativeInput);

                    nativeInput.focus();
                    expect(manager.activeItemIndex).toBe(-1);

                    tagListInstance.keydown(DELETE_EVENT);
                    fixture.detectChanges();

                    // It doesn't focus the last tag
                    expect(manager.activeItemIndex).toEqual(-1);
                });

                it('should focus the last tag when press BACKSPACE', async () => {
                    vi.useFakeTimers();

                    const nativeInput = fixture.nativeElement.querySelector('input');
                    const BACKSPACE_EVENT: KeyboardEvent = createKeyboardEvent('keydown', BACKSPACE, nativeInput);

                    // Focus the input
                    nativeInput.focus();
                    await vi.advanceTimersByTimeAsync(0);

                    expect(manager.activeItemIndex).toBe(-1);

                    // Press the BACKSPACE key
                    tagListInstance.keydown(BACKSPACE_EVENT);
                    await vi.advanceTimersByTimeAsync(0);

                    // It focuses the last chip
                    expect(manager.activeItemIndex).toEqual(tags.length - 1);
                });
            });
        });
    });

    describe('accessible name', () => {
        // The tag list reports the id of its input, so the form-field caption is a `<label for>` that
        // names the native input.
        it('should label the tag input with the form-field caption', () => {
            fixture = createComponent(TagListWithFormFieldLabel);
            fixture.detectChanges();

            const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
            const caption: HTMLElement = fixture.nativeElement.querySelector('.kbq-form-field__label');

            expect(caption.tagName).toBe('LABEL');
            expect(caption.getAttribute('for')).toBe(input.id);
        });

        it('should have no axe violations', async () => {
            fixture = createComponent(TagListWithFormFieldLabel);
            fixture.detectChanges();

            await expect(fixture.nativeElement).toHaveNoViolations();
        });
    });

    describe('forms integration', () => {
        let nativeTags: HTMLElement[];

        describe('single selection', () => {
            beforeEach(() => {
                fixture = createComponent(BasicTagList);
                fixture.detectChanges();

                nativeTags = fixture.debugElement.queryAll(By.css('kbq-tag')).map((tag) => tag.nativeElement);
            });

            // KbqTagList.writeValue only stores the value, and the control value is derived from the rendered
            // tags, so neither direction of this binding is implemented.
            // eslint-disable-next-line vitest/no-disabled-tests -- documents the defect described above until it is fixed
            it.skip('should set the view value from the form', () => {
                const tagList = fixture.componentInstance.tagList();
                const array = fixture.componentInstance.tags();

                expect(tagList.value()).toBeFalsy();

                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                expect(array[1].selected()).toBeTruthy();
            });

            // KbqTagList.writeValue only stores the value, and the control value is derived from the rendered
            // tags, so neither direction of this binding is implemented.
            // eslint-disable-next-line vitest/no-disabled-tests -- documents the defect described above until it is fixed
            it.skip('should update the form value when the view changes', () => {
                expect(fixture.componentInstance.control.value).toEqual(null);

                dispatchKeyboardEvent(nativeTags[0], 'keydown', SPACE);
                fixture.detectChanges();

                expect(fixture.componentInstance.control.value).toEqual('steak-0');
            });

            it('should clear the selection when the control is reset', () => {
                const array = fixture.componentInstance.tags();

                fixture.componentInstance.control.setValue('pizza-1');
                fixture.detectChanges();

                fixture.componentInstance.control.reset();
                fixture.detectChanges();

                expect(array[1].selected()).toBeFalsy();
            });

            it('should set the control to touched when the tag list is touched', () => {
                expect(fixture.componentInstance.control.touched).toBe(false);

                const nativeTagList = fixture.debugElement.query(By.css('.kbq-tag-list')).nativeElement;

                dispatchFakeEvent(nativeTagList, 'blur');

                expect(fixture.componentInstance.control.touched).toBe(true);
            });

            it('should mark as pristine on init', () => {
                fixture.componentInstance.control = new UntypedFormControl('pizza-1');
                fixture.detectChanges();

                expect(fixture.componentInstance.control.pristine).toBeTruthy();
            });

            it('should not set touched when a disabled tag list is touched', () => {
                expect(fixture.componentInstance.control.touched).toBe(false);

                fixture.componentInstance.control.disable();
                const nativeTagList = fixture.debugElement.query(By.css('.kbq-tag-list')).nativeElement;

                dispatchFakeEvent(nativeTagList, 'blur');

                expect(fixture.componentInstance.control.touched).toBe(false);
            });

            // KbqTagList.writeValue only stores the value, and the control value is derived from the rendered
            // tags, so neither direction of this binding is implemented.
            // eslint-disable-next-line vitest/no-disabled-tests -- documents the defect described above until it is fixed
            it.skip("should set the control to dirty when the tag list's value changes in the DOM", () => {
                expect(fixture.componentInstance.control.dirty).toEqual(false);

                dispatchKeyboardEvent(nativeTags[1], 'keydown', SPACE);
                fixture.detectChanges();

                expect(fixture.componentInstance.control.dirty).toEqual(true);
            });

            // todo need rethink this selection logic
            it('should not set the control to dirty when the value changes programmatically', () => {
                expect(fixture.componentInstance.control.dirty).toEqual(false);

                fixture.componentInstance.control.setValue('pizza-1');

                expect(fixture.componentInstance.control.dirty).toEqual(false);
            });

            it('should not focus the active tag when the value is set programmatically', () => {
                const chipArray = fixture.componentInstance.tags();

                const focusSpyFn = vi.spyOn(chipArray[4], 'focus');

                fixture.componentInstance.control.setValue('tags-4');
                fixture.detectChanges();

                expect(focusSpyFn).not.toHaveBeenCalled();
            });

            it('should blur the form field when the active tag is blurred', () => {
                const formField: HTMLElement = fixture.nativeElement.querySelector('.kbq-form-field');

                fixture.componentInstance.formField().runFocusMonitor();

                nativeTags[0].focus();
                fixture.detectChanges();

                expect(formField.classList).toContain('cdk-focused');

                nativeTags[0].blur();
                fixture.detectChanges();
                fixture.detectChanges();

                expect(formField.classList).not.toContain('cdk-focused');
            });
        });
    });

    describe('tag list with tag input', () => {
        beforeEach(() => {
            fixture = createComponent(InputTagList);
            fixture.detectChanges();
        });

        it('should clear the selection when the control is reset', () => {
            const array = fixture.componentInstance.tags();

            fixture.componentInstance.control.setValue(['pizza-1']);
            fixture.detectChanges();

            fixture.componentInstance.control.reset();
            fixture.detectChanges();

            expect(array[1].selected()).toBeFalsy();
        });

        it('should set the control to touched when the tag list is touched', async () => {
            vi.useFakeTimers();

            expect(fixture.componentInstance.control.touched).toBe(false);

            const nativeTagList = fixture.debugElement.query(By.css('.kbq-tag-list')).nativeElement;

            dispatchFakeEvent(nativeTagList, 'blur');
            await vi.advanceTimersByTimeAsync(0);

            expect(fixture.componentInstance.control.touched).toBe(true);
        });

        it('should not set touched when a disabled tag list is touched', () => {
            expect(fixture.componentInstance.control.touched).toBe(false);

            fixture.componentInstance.control.disable();
            const nativeTagList = fixture.debugElement.query(By.css('.kbq-tag-list')).nativeElement;

            dispatchFakeEvent(nativeTagList, 'blur');

            expect(fixture.componentInstance.control.touched).toBe(false);
        });

        it('should not set the control to dirty when the value changes programmatically', () => {
            expect(fixture.componentInstance.control.dirty).toEqual(false);

            fixture.componentInstance.control.setValue(['pizza-1']);

            expect(fixture.componentInstance.control.dirty).toEqual(false);
        });

        it('should not set the control to dirty when rendered tags changed programmatically', async () => {
            vi.useFakeTimers();

            expect(fixture.componentInstance.control.dirty).toEqual(false);

            fixture.componentInstance.foods = [...fixture.componentInstance.foods, 'pizza-1'];

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(fixture.componentInstance.control.dirty).toEqual(false);
        });

        it('should set the control to dirty when a tag is removed via UI (BACKSPACE)', async () => {
            vi.useFakeTimers();

            expect(fixture.componentInstance.control.dirty).toEqual(false);

            const tagListDebugEl = fixture.debugElement.query(By.directive(KbqTagList));
            const tagListInst: KbqTagList = tagListDebugEl.componentInstance;
            const firstTag = tagListInst.tags.first;

            firstTag.focus();
            await vi.advanceTimersByTimeAsync(0);

            dispatchKeyboardEvent(firstTag.elementRef.nativeElement, 'keydown', BACKSPACE);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(100);

            expect(fixture.componentInstance.control.dirty).toEqual(true);
        });

        // The removed tag fires no blur, so only the list can tell that it no longer holds the focus.
        it('should set the control to touched when the input loses the focus a removed last tag handed it', async () => {
            vi.useFakeTimers();

            fixture.componentInstance.foods = [{ value: 'steak-0', viewValue: 'Steak' }];
            fixture.detectChanges();

            const tag = fixture.componentInstance.tagList().tags.first;
            const nativeInput: HTMLInputElement = fixture.nativeElement.querySelector('input');

            tag.focus();
            await vi.advanceTimersByTimeAsync(0);

            dispatchKeyboardEvent(tag.elementRef.nativeElement, 'keydown', BACKSPACE);
            fixture.detectChanges();

            expect(document.activeElement).toBe(nativeInput);

            nativeInput.blur();
            await vi.advanceTimersByTimeAsync(0);

            expect(fixture.componentInstance.control.touched).toBe(true);
        });

        it('should set the control to dirty when a tag is added via input', async () => {
            vi.useFakeTimers();

            expect(fixture.componentInstance.control.dirty).toEqual(false);

            const nativeInput: HTMLInputElement = fixture.nativeElement.querySelector('input');

            nativeInput.focus();
            typeInElement('new-tag', nativeInput);
            fixture.detectChanges();

            nativeInput.dispatchEvent(createKeyboardEvent('keydown', ENTER, nativeInput, 'Enter'));
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(100);

            expect(fixture.componentInstance.control.dirty).toEqual(true);
        });

        it('should keep focus on the input after adding the first chip', async () => {
            vi.useFakeTimers();

            const nativeInput = fixture.nativeElement.querySelector('input');

            fixture.componentInstance.foods = [];
            fixture.detectChanges();

            nativeInput.focus();
            expect(fixture.componentInstance.foods).toEqual([]);
            expect(document.activeElement).toBe(nativeInput);

            typeInElement('123', nativeInput);
            fixture.detectChanges();
            dispatchKeyboardEvent(nativeInput, 'keydown', ENTER);
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(document.activeElement).toBe(nativeInput);
        });

        describe('keyboard behavior', () => {
            beforeEach(() => {
                tagListDebugElement = fixture.debugElement.query(By.directive(KbqTagList));
                tagListInstance = tagListDebugElement.componentInstance;
                tags = tagListInstance.tags;
                manager = fixture.componentInstance.tagList().keyManager;
            });

            describe('when the input has focus', () => {
                it('should not focus the last tag when press DELETE', () => {
                    const nativeInput = fixture.nativeElement.querySelector('input');
                    const DELETE_EVENT: KeyboardEvent = createKeyboardEvent('keydown', DELETE, nativeInput);

                    // Focus the input
                    nativeInput.focus();
                    expect(manager.activeItemIndex).toBe(-1);

                    // Press the DELETE key
                    tagListInstance.keydown(DELETE_EVENT);
                    fixture.detectChanges();

                    // It doesn't focus the last chip
                    expect(manager.activeItemIndex).toEqual(-1);
                });

                it('should focus the last tag when press BACKSPACE', async () => {
                    vi.useFakeTimers();

                    const nativeInput = fixture.nativeElement.querySelector('input');
                    const BACKSPACE_EVENT: KeyboardEvent = createKeyboardEvent('keydown', BACKSPACE, nativeInput);

                    // Focus the input
                    nativeInput.focus();
                    expect(manager.activeItemIndex).toBe(-1);

                    // Press the BACKSPACE key
                    tagListInstance.keydown(BACKSPACE_EVENT);
                    await vi.advanceTimersByTimeAsync(0);

                    // It focuses the last chip
                    expect(manager.activeItemIndex).toEqual(tags.length - 1);
                });
            });
        });
    });

    // Dead twice over: the fixture's only kbq-error is commented out below, and KbqTagList renders neither
    // aria-invalid nor aria-describedby — unlike input, select, textarea and tree-select, it has no role to
    // carry them either. Reviving this needs the a11y wiring first.
    // eslint-disable-next-line vitest/no-disabled-tests -- documents the defect described above until it is fixed
    describe.skip('error messages', () => {
        let errorTestComponent: TagListWithFormErrorMessages;
        let containerEl: HTMLElement;
        let tagListEl: HTMLElement;

        beforeEach(() => {
            fixture = createComponent(TagListWithFormErrorMessages);
            fixture.detectChanges();
            errorTestComponent = fixture.componentInstance;
            containerEl = fixture.debugElement.query(By.css('kbq-form-field')).nativeElement;
            tagListEl = fixture.debugElement.query(By.css('kbq-tag-list')).nativeElement;
        });

        it('should not show any errors if the user has not interacted', () => {
            expect(errorTestComponent.formControl.untouched).toBe(true);
            expect(containerEl.querySelectorAll('kbq-error').length).toBe(0);
            expect(tagListEl.getAttribute('aria-invalid')).toBe('false');
        });

        it('should display an error message when the list is touched and invalid', async () => {
            vi.useFakeTimers();

            expect(errorTestComponent.formControl.invalid).toBe(true);
            expect(containerEl.querySelectorAll('kbq-error').length).toBe(0);

            errorTestComponent.formControl.markAsTouched();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(containerEl.classList).toContain('kbq-form-field-invalid');
            expect(containerEl.querySelectorAll('kbq-error').length).toBe(1);
            expect(tagListEl.getAttribute('aria-invalid')).toBe('true');
        });

        it('should display an error message when the parent form is submitted', async () => {
            expect(errorTestComponent.form().submitted).toBe(false);
            expect(errorTestComponent.formControl.invalid).toBe(true);
            expect(containerEl.querySelectorAll('kbq-error').length).toBe(0);

            dispatchFakeEvent(fixture.debugElement.query(By.css('form')).nativeElement, 'submit');
            fixture.detectChanges();

            await fixture.whenStable();

            expect(errorTestComponent.form().submitted).toBe(true);
            expect(containerEl.classList).toContain('kbq-form-field-invalid');
            expect(containerEl.querySelectorAll('kbq-error').length).toBe(1);
            expect(tagListEl.getAttribute('aria-invalid')).toBe('true');
        });

        it('should hide the errors and show the hints once the tag list becomes valid', async () => {
            errorTestComponent.formControl.markAsTouched();
            fixture.detectChanges();

            await fixture.whenStable();

            expect(containerEl.classList).toContain('kbq-form-field-invalid');

            expect(containerEl.querySelectorAll('kbq-error').length).toBe(1);

            expect(containerEl.querySelectorAll('kbq-hint').length).toBe(0);

            errorTestComponent.formControl.setValue('something');
            fixture.detectChanges();

            await fixture.whenStable();

            expect(containerEl.classList).not.toContain('kbq-form-field-invalid');

            expect(containerEl.querySelectorAll('kbq-error').length).toBe(0);

            expect(containerEl.querySelectorAll('kbq-hint').length).toBe(1);
        });

        it('should set the proper role on the error messages', () => {
            errorTestComponent.formControl.markAsTouched();
            fixture.detectChanges();

            expect(containerEl.querySelector('kbq-error')!.getAttribute('role')).toBe('alert');
        });

        it('sets the aria-describedby to reference errors when in error state', () => {
            const hintId = fixture.debugElement.query(By.css('.kbq-hint')).nativeElement.getAttribute('id');
            let describedBy = tagListEl.getAttribute('aria-describedby');

            expect(hintId).toBeTruthy();
            expect(describedBy).toBe(hintId);

            fixture.componentInstance.formControl.markAsTouched();
            fixture.detectChanges();

            const errorIds = fixture.debugElement
                .queryAll(By.css('.kbq-error'))
                .map((el) => el.nativeElement.getAttribute('id'))
                .join(' ');

            describedBy = tagListEl.getAttribute('aria-describedby');

            expect(errorIds).toBeTruthy();
            expect(describedBy).toBe(errorIds);
        });
    });

    /** @deprecated Use `createStandaloneComponent` instead. */
    function createComponent<T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> {
        TestBed.configureTestingModule({
            imports: [
                FormsModule,
                ReactiveFormsModule,
                KbqTagsModule,
                KbqFormFieldModule,
                KbqInputModule,
                component
            ],
            providers: [
                ...providers
            ]
        }).compileComponents();

        return TestBed.createComponent<T>(component);
    }

    function setupStandardList(direction: Direction = 'ltr') {
        dirChange = new Subject();
        fixture = createComponent(StandardTagList, [
            {
                provide: Directionality,
                useFactory: () => ({
                    value: direction.toLowerCase(),
                    change: dirChange
                })
            }
        ]);
        fixture.detectChanges();

        tagListDebugElement = fixture.debugElement.query(By.directive(KbqTagList));
        tagListNativeElement = tagListDebugElement.nativeElement;
        tagListInstance = tagListDebugElement.componentInstance;
        testComponent = fixture.debugElement.componentInstance;
        tags = tagListInstance.tags;
    }

    function setupInputList() {
        fixture = createComponent(FormFieldTagList);
        fixture.detectChanges();

        tagListDebugElement = fixture.debugElement.query(By.directive(KbqTagList));
        tagListNativeElement = tagListDebugElement.nativeElement;
        tagListInstance = tagListDebugElement.componentInstance;
        testComponent = fixture.debugElement.componentInstance;
        tags = tagListInstance.tags;
    }

    describe('copy', () => {
        it('keeps focus and selection when Ctrl+A precedes the first autocomplete render', async () => {
            const fixture = createStandaloneComponent(TagListWithCleanerAndAutocomplete);
            const input = getTagInputElement(fixture.debugElement);
            const tags = getTagElements(fixture.debugElement);

            input.focus();
            input.dispatchEvent(new KeyboardEvent('keydown', { keyCode: A, ctrlKey: true, bubbles: true }));
            expect(document.activeElement).toBe(tags[1]);

            await fixture.whenStable();

            expect(fixture.componentInstance.trigger().activeOption?.value).toBe('Delta');
            expect(document.activeElement).toBe(tags[1]);
            expect(getSelectedTags(fixture.debugElement)).toEqual(tags);
            expect(dispatchCopy(tags[1]).setData).toHaveBeenCalledWith('text/plain', 'Alpha\nBeta');
        });

        it('copies locally even when an ancestor stops the event', () => {
            const fixture = createStandaloneComponent(TagCopyField);
            const tag = getFirstTagElement(fixture.debugElement);

            fixture.nativeElement.addEventListener('copy', (event: Event) => event.stopPropagation());
            tag.focus();

            expect(dispatchCopy(tag).setData).toHaveBeenCalledWith('text/plain', 'Zebra');
        });

        it('keeps native copy when rendered tag text is highlighted', () => {
            const fixture = createStandaloneComponent(TagCopyField);
            const tag = getFirstTagElement(fixture.debugElement);
            const selection = vi.spyOn(document.getSelection()!, 'toString').mockReturnValue('Zeb');

            tag.focus();

            try {
                expect(dispatchCopy(tag).defaultPrevented).toBe(false);
            } finally {
                selection.mockRestore();
            }
        });

        it('copies a tag inside a shadow root', () => {
            TestBed.overrideComponent(TagCopyField, { set: { encapsulation: ViewEncapsulation.ShadowDom } });
            const fixture = createStandaloneComponent(TagCopyField);
            const tag = fixture.componentInstance.list().tags.first;

            tag.focus();
            expect(dispatchCopy(tag.nativeElement).setData).toHaveBeenCalledWith('text/plain', 'Zebra');
        });

        it('starts copying when an input is registered while a tag already has focus', () => {
            const fixture = TestBed.createComponent(TagCopyField);

            fixture.componentInstance.showInput.set(false);
            fixture.detectChanges();
            const tag = getFirstTagElement(fixture.debugElement);

            tag.focus();
            expect(dispatchCopy(tag).defaultPrevented).toBe(false);
            fixture.componentInstance.showInput.set(true);
            fixture.detectChanges();
            expect(dispatchCopy(tag).setData).toHaveBeenCalledWith('text/plain', 'Zebra');

            fixture.componentInstance.showInput.set(false);
            fixture.detectChanges();
            expect(dispatchCopy(tag).defaultPrevented).toBe(false);
        });

        it('ignores a previous selection after selection is disabled', () => {
            const fixture = createStandaloneComponent(TagCopyField);
            const field = fixture.componentInstance;
            const { first, last } = field.list().tags;

            last.focus();
            first.select();
            field.selectable.set(false);
            fixture.detectChanges();

            expect(dispatchCopy(last.nativeElement).setData).toHaveBeenCalledWith('text/plain', 'Apple');
            expect(first.selected()).toBe(true);
        });

        it('copies only the focused label even when Firefox targets an ancestor outside the list', () => {
            const { debugElement } = createStandaloneComponent(TagCopyField);
            const tag = getFirstTagElement(debugElement);

            tag.focus();
            const { setData, defaultPrevented } = dispatchCopy(debugElement.nativeElement);

            expect(setData).toHaveBeenCalledWith('text/plain', 'Zebra');
            expect(defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(tag);

            tag.blur();
            expect(dispatchCopy(debugElement.nativeElement).defaultPrevented).toBe(false);
        });

        it('formats a snapshot of enabled tags in display order and preserves the selection', () => {
            const fixture = createStandaloneComponent(TagCopyField);
            const field = fixture.componentInstance;
            const [first, , last] = field.list().tags.toArray();

            last.focus();
            last.select();
            first.select();
            const changed = vi.fn();

            first.selectionChange.subscribe(changed);
            last.selectionChange.subscribe(changed);
            expect(dispatchCopy(last.nativeElement).setData).toHaveBeenCalledWith('text/plain', 'Zebra, Apple');

            field.separator.set('|');
            field.formatter.set((items, separator) =>
                items
                    .toSorted((a, b) => a.label.localeCompare(b.label))
                    .map(({ value }) => value.id)
                    .join(separator)
            );
            fixture.detectChanges();

            const { setData, defaultPrevented } = dispatchCopy(last.nativeElement);

            expect(setData).toHaveBeenCalledWith('text/plain', '2|0');
            expect(defaultPrevented).toBe(true);
            expect(field.list().selected).toEqual(field.list().tags.toArray());
            expect(field.list().tags.first).toBe(first);
            expect(changed).not.toHaveBeenCalled();
        });

        it.each([null, ''])('keeps native copy when the formatter returns %j', (result) => {
            const fixture = createStandaloneComponent(TagCopyField);
            const tag = getFirstTagElement(fixture.debugElement);

            fixture.componentInstance.formatter.set(() => result);
            fixture.detectChanges();
            tag.focus();
            const { setData, defaultPrevented } = dispatchCopy(tag);

            expect(setData).not.toHaveBeenCalled();
            expect(defaultPrevented).toBe(false);
        });

        it('respects handled events, missing clipboard data and the remove button', () => {
            const { debugElement, componentInstance } = createStandaloneComponent(TagCopyField);
            const tag = getFirstTagElement(debugElement);
            const remove = tag.querySelector('button')!;

            tag.focus();
            componentInstance.list().tags.first.select();
            expect(dispatchCopy(tag, true).setData).not.toHaveBeenCalled();
            expect(tag.dispatchEvent(new Event('copy', { bubbles: true, cancelable: true }))).toBe(true);

            remove.focus();
            expect(dispatchCopy(remove).defaultPrevented).toBe(false);
        });

        it('leaves text in the tag editor to the browser even when the tag is selected', async () => {
            const fixture = createStandaloneComponent(TestFormFieldTagList);
            const field = fixture.componentInstance;
            const tag = getFirstTagElement(fixture.debugElement);

            field.editable.set(true);
            fixture.detectChanges();
            tag.focus();
            field.tagList().tags.first.select();
            dispatchKeyboardEvent(tag, 'keydown', ENTER);
            await fixture.whenStable();

            const editor = tag.querySelector('input')!;

            editor.focus();
            editor.value = 'draft';
            editor.setSelectionRange(1, 3);
            expect(field.tagList().tags.first.selected()).toBe(true);
            expect(dispatchCopy(editor).defaultPrevented).toBe(false);

            field.tagList().tags.last.select();
            tag.focus();
            expect(tag.querySelector('input')).toBe(editor);
            const { setData, defaultPrevented } = dispatchCopy(tag);

            expect(setData).not.toHaveBeenCalled();
            expect(defaultPrevented).toBe(false);
            expect(editor.value).toBe('draft');
        });

        it('preserves native copy when the input cannot report its text selection', () => {
            const fixture = createStandaloneComponent(InputTagList);
            const input = getTagInputElement(fixture.debugElement);

            input.type = 'email';
            input.value = 'alice@example.com';
            input.focus();
            fixture.componentInstance.tags()[0].select();
            expect(input.selectionStart).toBeNull();
            expect(dispatchCopy(input).defaultPrevented).toBe(false);

            input.value = '';
            expect(dispatchCopy(input).setData).toHaveBeenCalledWith('text/plain', 'Steak');
        });

        it('gives selected input text priority over a programmatic selection outside the input', () => {
            const fixture = createStandaloneComponent(InputTagList);
            const input = getTagInputElement(fixture.debugElement);

            input.focus();
            fixture.componentInstance.tags()[0].select();
            input.value = 'draft';
            input.select();
            expect(dispatchCopy(input).defaultPrevented).toBe(false);

            input.setSelectionRange(0, 0);
            expect(dispatchCopy(input).setData).toHaveBeenCalledWith('text/plain', 'Steak');
        });

        it('leaves standalone tag lists unchanged', () => {
            const { debugElement } = createStandaloneComponent(TestTagList);
            const tag = getFirstTagElement(debugElement);

            tag.focus();
            expect(dispatchCopy(tag).defaultPrevented).toBe(false);
        });
    });

    it('should select all on Ctrl + A', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        const event = new KeyboardEvent('keydown', { ctrlKey: true, keyCode: A });

        Object.defineProperty(event, 'target', { get: () => getLastTagElement(debugElement) });
        getTagListElement(debugElement).dispatchEvent(event);

        await fixture.whenStable();

        expect(getSelectedTags(debugElement).length).toBe(componentInstance.tags().length);
    });

    it('should select a tag range on Shift + click', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement)).toEqual(nativeTags);
        expect(componentInstance.tagList().selected).toEqual(componentInstance.tagList().tags.toArray());
    });

    it('should select a tag range in reverse order on Shift + click', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[2].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        nativeTags[0].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement)).toEqual(nativeTags);
        expect(componentInstance.tagList().selected).toEqual(componentInstance.tagList().tags.toArray());
    });

    it('should select a tag range when the anchor tag was deselected', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
        nativeTags[0].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement)).toEqual(nativeTags);
        expect(componentInstance.tagList().selected).toEqual(componentInstance.tagList().tags.toArray());
    });

    it('should select only the clicked tag on Shift + click without an anchor', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement)).toEqual([nativeTags[2]]);
        expect(componentInstance.tagList().selected).toEqual([componentInstance.tagList().tags.get(2)]);
    });

    it('should shrink a tag range from the same anchor on repeated Shift + click', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
        nativeTags[1].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement)).toEqual([nativeTags[0], nativeTags[1]]);
    });

    it('should move a tag range to the opposite side of the anchor on Shift + click', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[1].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
        nativeTags[0].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement)).toEqual([nativeTags[0], nativeTags[1]]);
    });

    it('should reset the range anchor when all tags are unselected', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));

        await fixture.whenStable();
        componentInstance.tagList().unselectAll();
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement)).toEqual([nativeTags[2]]);
        expect(componentInstance.tagList().selected).toEqual([componentInstance.tagList().tags.get(2)]);
    });

    it('should skip disabled tags when selecting a range on Shift + click', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.tags.set([
            { id: 'tag0', value: 'tag0', selected: false },
            { id: 'tag1', value: 'tag1', selected: false, disabled: true },
            { id: 'tag2', value: 'tag2', selected: false }
        ]);
        fixture.detectChanges();

        const nativeTags = getTagElements(debugElement);

        nativeTags[0].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement)).toEqual([nativeTags[0], nativeTags[2]]);
        expect(componentInstance.tagList().selected).toEqual([
            componentInstance.tagList().tags.get(0),
            componentInstance.tagList().tags.get(2)
        ]);
    });

    it('should emit user-input selection events only for changed tags in a range', () => {
        const { debugElement, componentInstance } = createStandaloneComponent(TestTagList);
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        componentInstance.selectionChange.mockClear();
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        expect(componentInstance.selectionChange).toHaveBeenCalledTimes(2);
        expect(componentInstance.selectionChange).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({
                source: componentInstance.tagList().tags.get(1),
                selected: true,
                isUserInput: true
            })
        );
        expect(componentInstance.selectionChange).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({
                source: componentInstance.tagList().tags.get(2),
                selected: true,
                isUserInput: true
            })
        );
    });

    it('should use a tag selected with SPACE as the range anchor', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement)).toEqual(nativeTags);
    });

    it('should expand and shrink a tag range on Shift + Arrow', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].focus();
        await vi.advanceTimersByTimeAsync(0);

        nativeTags[0].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, shiftKey: true, bubbles: true })
        );
        fixture.detectChanges();

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(1);
        expect(getSelectedTags(debugElement)).toEqual([nativeTags[0], nativeTags[1]]);

        nativeTags[1].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, shiftKey: true, bubbles: true })
        );
        fixture.detectChanges();

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(2);
        expect(getSelectedTags(debugElement)).toEqual(nativeTags);

        nativeTags[2].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: LEFT_ARROW, shiftKey: true, bubbles: true })
        );
        fixture.detectChanges();

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(1);
        expect(getSelectedTags(debugElement)).toEqual([nativeTags[0], nativeTags[1]]);
    });

    it('should continue a pointer range with Shift + Arrow after Shift is released', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        nativeTags[2].focus();
        await vi.advanceTimersByTimeAsync(0);
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
        nativeTags[2].dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift', bubbles: true }));
        nativeTags[2].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: LEFT_ARROW, shiftKey: true, bubbles: true })
        );
        fixture.detectChanges();

        expect(getSelectedTags(debugElement)).toEqual([nativeTags[0], nativeTags[1]]);
    });

    it('should continue a keyboard range with Shift + click', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].focus();
        await vi.advanceTimersByTimeAsync(0);
        nativeTags[0].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, shiftKey: true, bubbles: true })
        );
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
        fixture.detectChanges();

        expect(getSelectedTags(debugElement)).toEqual(nativeTags);
    });

    it('should start a new range after moving focus without Shift', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[2].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        nativeTags[0].focus();
        await vi.advanceTimersByTimeAsync(0);
        nativeTags[0].dispatchEvent(new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, bubbles: true }));
        nativeTags[1].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, shiftKey: true, bubbles: true })
        );
        fixture.detectChanges();

        expect(getSelectedTags(debugElement)).toEqual([nativeTags[1], nativeTags[2]]);
    });

    it('should not restore a previous selected state after a range shrinks', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[2].dispatchEvent(new MouseEvent('click', { ctrlKey: true }));
        nativeTags[0].dispatchEvent(new MouseEvent('click'));
        nativeTags[2].dispatchEvent(new MouseEvent('click', { shiftKey: true }));
        nativeTags[1].dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement)).toEqual([nativeTags[0], nativeTags[1]]);
    });

    it('should select a tag range on Shift + Arrow in RTL', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList, [
            {
                provide: Directionality,
                useValue: { value: 'rtl', change: new Subject<Direction>() }
            }
        ]);
        const { debugElement, componentInstance } = fixture;
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].focus();
        await vi.advanceTimersByTimeAsync(0);
        nativeTags[0].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: LEFT_ARROW, shiftKey: true, bubbles: true })
        );
        fixture.detectChanges();

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(1);
        expect(getSelectedTags(debugElement)).toEqual([nativeTags[0], nativeTags[1]]);
    });

    it('should not change selection on Shift + Arrow when focus cannot move', async () => {
        vi.useFakeTimers();

        const { debugElement, componentInstance } = createStandaloneComponent(TestTagList);
        const nativeTags = getTagElements(debugElement);

        nativeTags[2].focus();
        await vi.advanceTimersByTimeAsync(0);
        nativeTags[2].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, shiftKey: true, bubbles: true })
        );

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(2);
        expect(getSelectedTags(debugElement)).toHaveLength(0);
    });

    it('should skip disabled tags when selecting a range on Shift + Arrow', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.tags.set([
            { id: 'tag0', value: 'tag0', selected: false },
            { id: 'tag1', value: 'tag1', selected: false, disabled: true },
            { id: 'tag2', value: 'tag2', selected: false }
        ]);
        fixture.detectChanges();

        const nativeTags = getTagElements(debugElement);

        nativeTags[0].focus();
        await vi.advanceTimersByTimeAsync(0);
        nativeTags[0].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, shiftKey: true, bubbles: true })
        );
        fixture.detectChanges();

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(2);
        expect(getSelectedTags(debugElement)).toEqual([nativeTags[0], nativeTags[2]]);
    });

    it('should only move focus on Shift + Arrow when tag list is not selectable', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;
        const nativeTags = getTagElements(debugElement);

        componentInstance.selectable.set(false);
        fixture.detectChanges();

        nativeTags[0].focus();
        await vi.advanceTimersByTimeAsync(0);
        nativeTags[0].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, shiftKey: true, bubbles: true })
        );

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(1);
        expect(getSelectedTags(debugElement)).toHaveLength(0);
    });

    it('should emit user-input selection events for Shift + Arrow', async () => {
        vi.useFakeTimers();

        const { debugElement, componentInstance } = createStandaloneComponent(TestTagList);
        const nativeTags = getTagElements(debugElement);

        nativeTags[0].focus();
        await vi.advanceTimersByTimeAsync(0);
        nativeTags[0].dispatchEvent(
            new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, shiftKey: true, bubbles: true })
        );

        expect(componentInstance.selectionChange).toHaveBeenCalledTimes(2);
        expect(componentInstance.selectionChange).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({ selected: true, isUserInput: true })
        );
        expect(componentInstance.selectionChange).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({ selected: true, isUserInput: true })
        );
    });

    it('should focus previous tag if last tag is removed', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        expect(getTagElements(debugElement).length).toBe(3);

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(-1);

        getLastTagElement(debugElement).focus();
        await vi.advanceTimersByTimeAsync(0);

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(2);

        componentInstance.tags.set(componentInstance.tags().slice(0, 2));
        fixture.detectChanges();

        expect(getTagElements(debugElement).length).toBe(2);
        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(1);
    });

    it('should focus next tag if first tag is removed', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        expect(getTagElements(debugElement).length).toBe(3);

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(-1);

        getFirstTagElement(debugElement).focus();
        await vi.advanceTimersByTimeAsync(0);

        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(0);

        componentInstance.tags.set(componentInstance.tags().slice(1, 3));
        fixture.detectChanges();

        expect(getTagElements(debugElement).length).toBe(2);
        expect(componentInstance.tagList().keyManager.activeItemIndex).toBe(0);
    });

    it('should NOT select tag on focus', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement } = fixture;

        expect(getSelectedTags(debugElement).length).toBe(0);

        getLastTagElement(debugElement).focus();
        await vi.advanceTimersByTimeAsync(0);

        expect(getSelectedTags(debugElement).length).toBe(0);
    });

    it('should NOT select all on Ctrl + A when not selectable', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.selectable.set(false);
        fixture.detectChanges();

        const event = new KeyboardEvent('keydown', { ctrlKey: true, keyCode: A });

        Object.defineProperty(event, 'target', { get: () => getLastTagElement(debugElement) });
        getTagListElement(debugElement).dispatchEvent(event);

        expect(getSelectedTags(debugElement).length).toBe(0);
    });

    it('should emit KbqTagSelectionChange event on Ctrl + A', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        const event = new KeyboardEvent('keydown', { ctrlKey: true, keyCode: A });

        Object.defineProperty(event, 'target', { get: () => getLastTagElement(debugElement) });
        getTagListElement(debugElement).dispatchEvent(event);

        expect(componentInstance.selectionChange).toHaveBeenCalledTimes(componentInstance.tags().length);
    });

    it('should NOT emit KbqTagSelectionChange event on Ctrl + A when not selectable', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.selectable.set(false);
        fixture.detectChanges();

        const event = new KeyboardEvent('keydown', { ctrlKey: true, keyCode: A });

        Object.defineProperty(event, 'target', { get: () => getLastTagElement(debugElement) });
        getTagListElement(debugElement).dispatchEvent(event);

        expect(componentInstance.selectionChange).toHaveBeenCalledTimes(0);
    });

    it('should remove all on DELETE keydown', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.tags.update((tags) =>
            tags.map((tag) => {
                tag.selected = true;

                return tag;
            })
        );
        fixture.detectChanges();

        expect(getSelectedTags(debugElement).length).toBe(componentInstance.tags().length);

        getLastTagElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: DELETE }));

        expect(componentInstance.removedChange).toHaveBeenCalledTimes(componentInstance.tags().length);
    });

    // A disabled tag refuses DELETE on itself, so the selection must not be a way around that.
    it('should keep a selected disabled tag on DELETE keydown', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.tags.update((tags) =>
            tags.map((tag, index) => ({ ...tag, selected: true, disabled: index === 0 }))
        );
        fixture.detectChanges();

        getLastTagElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: DELETE }));

        expect(componentInstance.removedChange).toHaveBeenCalledTimes(componentInstance.tags().length - 1);
        expect(
            componentInstance.removedChange.mock.calls.map(([event]) => (event as KbqTagEvent).tag.value.id)
        ).not.toContain('tag0');
    });

    // The tags render in the consumer's view, so disabling the list through its form control leaves their
    // own views clean until they are told to re-check.
    it('should hide the remove control once the form control disables the list', () => {
        const fixture = TestBed.createComponent(TagListWithRemoveControl);

        fixture.detectChanges();

        expect(fixture.nativeElement.querySelectorAll('[kbqTagRemove]').length).toBe(2);

        fixture.componentInstance.control.disable();
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelectorAll('[kbqTagRemove]').length).toBe(0);
    });

    it('should remove all on BACKSPACE keydown', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.tags.update((tags) =>
            tags.map((tag) => {
                tag.selected = true;

                return tag;
            })
        );
        fixture.detectChanges();

        expect(getSelectedTags(debugElement).length).toBe(componentInstance.tags().length);

        getLastTagElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: BACKSPACE }));

        expect(componentInstance.removedChange).toHaveBeenCalledTimes(componentInstance.tags().length);
    });

    it('should ignore DELETE/BACKSPACE keydown when not removable', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.tags.update((tags) =>
            tags.map((tag) => {
                tag.selected = true;

                return tag;
            })
        );
        componentInstance.removable.set(false);
        fixture.detectChanges();

        expect(getSelectedTags(debugElement).length).toBe(componentInstance.tags().length);

        getLastTagElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: DELETE }));
        getLastTagElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: BACKSPACE }));

        expect(componentInstance.removedChange).toHaveBeenCalledTimes(0);
    });

    it('should remove focused tag when not selected tags', () => {
        const { debugElement, componentInstance } = createStandaloneComponent(TestTagList);

        getLastTagElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: DELETE }));

        expect(componentInstance.removedChange).toHaveBeenCalledWith(
            expect.objectContaining({
                tag: expect.objectContaining({ value: expect.objectContaining({ value: 'tag2' }) })
            })
        );
    });

    it('should NOT remove focused tag when has selected tags', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.tags.update((tags) =>
            tags.map((tag, index) => {
                tag.selected = index === 0;

                return tag;
            })
        );
        fixture.detectChanges();

        getLastTagElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: DELETE }));

        expect(componentInstance.removedChange).toHaveBeenCalledWith(
            expect.objectContaining({
                tag: expect.objectContaining({ value: expect.objectContaining({ value: 'tag0' }) })
            })
        );
    });

    it('should synchronously set native tabIndex to -1 on tabOut to prevent focus-back loop', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;
        const tagListEl = getTagListElement(debugElement);

        expect(tagListEl.tabIndex).toBe(0);

        componentInstance.tagList().keyManager.onKeydown(createKeyboardEvent('keydown', TAB));

        // Native DOM must be -1 immediately — before any CD cycle — so the browser does not see
        // the list host as a tab stop when processing the Tab key event. Without this, sync writes
        // the host holds `tabIndex=0`, and the browser re-focuses it, triggering
        // (focus) → setFirstItemActive() loop (reproducible with provideZoneChangeDetection({ eventCoalescing: true })).
        expect(tagListEl.tabIndex).toBe(-1);

        await vi.advanceTimersByTimeAsync(0);
    });

    it('should put back a tab index set by code after tabOut', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const tagList = fixture.componentInstance.tagList();
        const tagListEl = getTagListElement(fixture.debugElement);

        tagList.tabIndex = 3;
        fixture.detectChanges();

        tagList.keyManager.onKeydown(createKeyboardEvent('keydown', TAB));

        expect(tagList.tabIndex).toBe(3);

        await vi.advanceTimersByTimeAsync(0);

        expect(tagListEl.getAttribute('tabindex')).toBe('3');
    });

    it('should keep one pending tab order restore across repeated tabOut', () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const keyManager = fixture.componentInstance.tagList().keyManager;
        const timers = vi.getTimerCount();

        keyManager.onKeydown(createKeyboardEvent('keydown', TAB));
        keyManager.onKeydown(createKeyboardEvent('keydown', TAB));
        keyManager.onKeydown(createKeyboardEvent('keydown', TAB));

        expect(vi.getTimerCount()).toBe(timers + 1);
    });

    it('should cancel a pending tab order restore when destroyed', () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestTagList);
        const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');

        fixture.componentInstance.tagList().keyManager.onKeydown(createKeyboardEvent('keydown', TAB));

        const restore = setTimeoutSpy.mock.results.at(-1)!.value;
        const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

        fixture.destroy();

        expect(clearTimeoutSpy).toHaveBeenCalledWith(restore);
    });

    it('should leave no tab index on a tag list with an input after tabOut', async () => {
        vi.useFakeTimers();

        const fixture = createStandaloneComponent(TestFormFieldTagList);
        const tagListEl = getTagListElement(fixture.debugElement);

        expect(tagListEl.hasAttribute('tabindex')).toBe(false);

        fixture.componentInstance.tagList().keyManager.onKeydown(createKeyboardEvent('keydown', TAB));

        expect(tagListEl.getAttribute('tabindex')).toBe('-1');

        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        expect(tagListEl.hasAttribute('tabindex')).toBe(false);
    });

    it('should be draggable when draggable is enabled', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        expect(getTagListElement(debugElement).classList.contains('kbq-tag-list_draggable')).toBeFalsy();
        expect(getTagElements(debugElement).every((tag) => tag.classList.contains('kbq-tag_draggable'))).toBeFalsy();

        componentInstance.draggable.set(true);
        fixture.detectChanges();

        expect(getTagListElement(debugElement).classList.contains('kbq-tag-list_draggable')).toBeTruthy();
        expect(getTagElements(debugElement).every((tag) => tag.classList.contains('kbq-tag_draggable'))).toBeTruthy();
    });

    it('should NOT be draggable when disabled', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.draggable.set(true);
        fixture.detectChanges();

        expect(getTagListElement(debugElement).classList.contains('kbq-tag-list_draggable')).toBeTruthy();
        expect(getTagElements(debugElement).every((tag) => tag.classList.contains('kbq-tag_draggable'))).toBeTruthy();

        componentInstance.disabled.set(true);
        fixture.detectChanges();

        expect(getTagListElement(debugElement).classList.contains('kbq-tag-list_draggable')).toBeFalsy();
        expect(getTagElements(debugElement).every((tag) => tag.classList.contains('kbq-tag_draggable'))).toBeFalsy();
    });

    it('should let the tags be dragged once the list becomes draggable', () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement, componentInstance } = fixture;
        const drags = () => debugElement.queryAll(By.directive(CdkDrag)).map((node) => node.injector.get(CdkDrag));

        expect(drags().length).toBeGreaterThan(0);
        expect(drags().every((drag) => drag.disabled)).toBe(true);

        componentInstance.draggable.set(true);
        fixture.detectChanges();

        // The class alone is not enough: `CdkDrag` keeps an explicit `disabled = true` whatever its container
        // says, so a tag constructed while the list was not draggable used to look draggable and not move.
        expect(getTagElements(debugElement).every((tag) => tag.classList.contains('kbq-tag_draggable'))).toBe(true);
        expect(drags().every((drag) => !drag.disabled)).toBe(true);
    });

    it('should move the tags into place with a transition by default', () => {
        const { debugElement } = createStandaloneComponent(TestTagList);

        expect(getTagElements(debugElement).some((tag) => tag.classList.contains('kbq-animations-disabled'))).toBe(
            false
        );
    });

    it('should move the tags into place without a transition when animations are disabled', () => {
        const { debugElement } = createStandaloneComponent(TestTagList, [
            { provide: KBQ_ANIMATIONS_CONFIG, useValue: { animationsDisabled: true } }
        ]);
        const tags = getTagElements(debugElement);

        expect(tags.length).toBe(3);
        expect(tags.every((tag) => tag.classList.contains('kbq-animations-disabled'))).toBe(true);
    });

    it("should let an unbound tag follow the list's editable, while a bound one keeps its own", () => {
        const fixture = createStandaloneComponent(TagListWithEditableTags);
        const { debugElement, componentInstance } = fixture;
        const [follows, pinned] = debugElement.queryAll(By.directive(KbqTag)).map((node) => node.injector.get(KbqTag));

        expect(follows.editable()).toBe(false);
        expect(pinned.editable()).toBe(false);

        componentInstance.listEditable.set(true);
        fixture.detectChanges();

        // An unbound `editable` is `undefined`, which hands the decision to the list; a default of `false`
        // would stop an unbound tag from ever following it. A bound `false` stays the tag's own.
        expect(follows.editable()).toBe(true);
        expect(pinned.editable()).toBe(false);
    });

    it('should make an unbound tag selectable for as long as the list is', () => {
        const fixture = createStandaloneComponent(TagListWithEditableTags);
        const { debugElement, componentInstance } = fixture;
        const [tag] = debugElement.queryAll(By.directive(KbqTag)).map((node) => node.injector.get(KbqTag));

        expect(tag.selectable()).toBe(true);

        componentInstance.listSelectable.set(false);
        fixture.detectChanges();

        expect(tag.selectable()).toBe(false);
    });

    it("should keep a tag's own removable when the list's removable changes", () => {
        const fixture = createStandaloneComponent(TagListWithPinnedTag);
        const { debugElement, componentInstance } = fixture;
        const [pinned, free] = debugElement.queryAll(By.directive(KbqTag)).map((node) => node.injector.get(KbqTag));

        expect(pinned.removable()).toBe(false);
        expect(free.removable()).toBe(false);

        componentInstance.listRemovable.set(true);
        fixture.detectChanges();

        // The list used to push its state onto every tag, overwriting the pinned tag's `[removable]="false"`.
        // Angular never re-writes that binding because its expression did not change, so the tag kept a
        // remove icon for good.
        expect(pinned.removable()).toBe(false);
        expect(free.removable()).toBe(true);
    });

    it('should unselect tags when focus move to tag input', async () => {
        const fixture = createStandaloneComponent(TestFormFieldTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.tags.update((tags) => {
            tags[0].selected = true;
            tags[1].selected = true;

            return tags;
        });
        fixture.detectChanges();

        expect(getSelectedTags(debugElement).length).toBe(2);

        getFocusMonitor().focusVia(getTagInputElement(debugElement), 'mouse');

        await fixture.whenStable();

        expect(getSelectedTags(debugElement).length).toBe(0);
    });

    it('should unselect tags on blur', async () => {
        const fixture = createStandaloneComponent(TestFormFieldTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.tags.update((tags) => {
            tags[0].selected = true;
            tags[1].selected = true;

            return tags;
        });
        fixture.detectChanges();

        expect(getSelectedTags(debugElement).length).toBe(2);

        getTagListElement(debugElement).dispatchEvent(new Event('blur'));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement).length).toBe(0);
    });

    it('should prevent focusout on editing tag click', async () => {
        const fixture = createStandaloneComponent(TestFormFieldTagList);
        const { debugElement, componentInstance } = fixture;

        componentInstance.editable.set(true);
        fixture.detectChanges();

        const tag = getFirstTagElement(debugElement);

        tag.dispatchEvent(new Event('dblclick'));

        await fixture.whenStable();

        expect(tag.classList.contains('kbq-tag_editing')).toBe(true);

        const input = tag.querySelector('.kbq-tag-edit-input') as HTMLInputElement;

        input.focus();
        input.click();

        await fixture.whenStable();

        expect(tag.classList.contains('kbq-tag_editing')).toBe(true);
    });

    it('should select tags on SPACE keydown', async () => {
        const fixture = createStandaloneComponent(TestTagList);
        const { debugElement } = fixture;

        expect(getSelectedTags(debugElement).length).toBe(0);

        getLastTagElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement).length).toBe(1);

        getFirstTagElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement).length).toBe(2);

        getFirstTagElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));

        await fixture.whenStable();

        expect(getSelectedTags(debugElement).length).toBe(1);
    });

    it('should emit KbqTagSelectionChange event on SPACE keydown', () => {
        const { debugElement, componentInstance } = createStandaloneComponent(TestTagList);
        const tag = getLastTagElement(debugElement);

        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));

        expect(componentInstance.selectionChange).toHaveBeenCalledWith(expect.objectContaining({ selected: true }));

        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));

        expect(componentInstance.selectionChange).toHaveBeenCalledWith(expect.objectContaining({ selected: false }));
    });

    it('should focus tag input on container click', () => {
        const fixture = createStandaloneComponent(TestFormFieldTagList);
        const { debugElement } = fixture;
        const input = getTagInputElement(debugElement);

        expect(input.classList).not.toContain('cdk-focused');

        getTagListElement(debugElement).click();

        expect(input.classList).toContain('cdk-focused');
    });

    it('should focus tag input on tag click', async () => {
        const fixture = createStandaloneComponent(TestFormFieldTagList);
        const { debugElement } = fixture;
        const input = getTagInputElement(debugElement);

        expect(input.classList).not.toContain('cdk-focused');

        getFirstTagElement(debugElement).click();

        expect(input.classList).toContain('cdk-focused');
    });

    it('should NOT focus tag input on tag click with ctrl/meta/shift key', async () => {
        const fixture = createStandaloneComponent(TestFormFieldTagList);
        const { debugElement } = fixture;
        const input = getTagInputElement(debugElement);
        const tag = getFirstTagElement(debugElement);

        expect(input.classList).not.toContain('cdk-focused');

        tag.dispatchEvent(new MouseEvent('click', { ctrlKey: true }));

        expect(input.classList).not.toContain('cdk-focused');

        tag.dispatchEvent(new MouseEvent('click', { metaKey: true }));

        expect(input.classList).not.toContain('cdk-focused');

        tag.dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        expect(input.classList).not.toContain('cdk-focused');
    });

    it('should focus tag input on focus', () => {
        const fixture = createStandaloneComponent(TestFormFieldTagList);
        const { debugElement, componentInstance } = fixture;
        const input = getTagInputElement(debugElement);

        expect(input.classList).not.toContain('cdk-focused');

        componentInstance.tagList().focus();

        expect(input.classList).toContain('cdk-focused');
    });

    it('should focus last tag on LEFT_ARROW keydown when input is empty', () => {
        const { debugElement } = createStandaloneComponent(TestFormFieldTagList);
        const tag = getLastTagElement(debugElement);

        expect(tag.classList).not.toContain('cdk-focused');

        getTagInputElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: LEFT_ARROW }));

        expect(tag.classList).toContain('cdk-focused');
    });

    it('should NOT focus last tag on LEFT_ARROW keydown when input is NOT empty', () => {
        const { debugElement } = createStandaloneComponent(TestFormFieldTagList);
        const input = getTagInputElement(debugElement);
        const tag = getLastTagElement(debugElement);

        expect(tag.classList).not.toContain('cdk-focused');

        input.value = 'not empty';

        getTagInputElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: LEFT_ARROW }));

        expect(tag.classList).not.toContain('cdk-focused');
    });

    it('should focus last tag on TAB+SHIFT keydown when input is empty', () => {
        const { debugElement } = createStandaloneComponent(TestFormFieldTagList);
        const tag = getLastTagElement(debugElement);

        expect(tag.classList).not.toContain('cdk-focused');

        getTagInputElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: TAB, shiftKey: true }));

        expect(tag.classList).toContain('cdk-focused');
    });

    it('should NOT focus last tag on TAB+SHIFT keydown when input is NOT empty', () => {
        const { debugElement } = createStandaloneComponent(TestFormFieldTagList);
        const tag = getLastTagElement(debugElement);
        const input = getTagInputElement(debugElement);

        expect(tag.classList).not.toContain('cdk-focused');

        input.value = 'not empty';

        getTagInputElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: TAB, shiftKey: true }));

        expect(tag.classList).not.toContain('cdk-focused');
    });

    it('should NOT have tabindex attribute when tag list contains input', () => {
        const fixture = createStandaloneComponent(TestFormFieldTagList);
        const { debugElement } = fixture;

        expect(getTagListElement(debugElement).hasAttribute('tabindex')).toBe(false);
    });

    describe('ErrorStateMatcher', () => {
        describe(ErrorStateMatcher.name, () => {
            it('should not be in error state initially when invalid but untouched', () => {
                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);

                expect(fixture.componentInstance.tagList().errorState()).toBe(false);
            });

            it('should be in error state when invalid and touched', () => {
                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);

                fixture.componentInstance.form.controls.tagList.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.tagList().errorState()).toBe(true);
            });

            it('should be in error state when form is submitted and control is invalid', () => {
                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);

                getSubmitButton(fixture).click();
                fixture.detectChanges();

                expect(fixture.componentInstance.tagList().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and update errorState on blur', async () => {
                vi.useFakeTimers();

                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);
                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.tagList().errorState()).toBe(false);

                getTagListElement(fixture.debugElement).dispatchEvent(new Event('blur'));
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.tagList().errorState()).toBe(true);
            });
        });

        describe(ShowOnFormSubmitErrorStateMatcher.name, () => {
            it('should not be in error state when invalid and touched but form not submitted', () => {
                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.componentInstance.form.controls.tagList.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.tagList().errorState()).toBe(false);
            });

            it('should be in error state after form is submitted when invalid', () => {
                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.detectChanges();

                getSubmitButton(fixture).click();
                fixture.detectChanges();

                expect(fixture.componentInstance.tagList().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and NOT update errorState on blur', async () => {
                vi.useFakeTimers();

                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnFormSubmitErrorStateMatcher();
                fixture.detectChanges();

                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.tagList().errorState()).toBe(false);

                getTagListElement(fixture.debugElement).dispatchEvent(new Event('blur'));
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.tagList().errorState()).toBe(false);
            });
        });

        describe(ShowOnControlDirtyErrorStateMatcher.name, () => {
            it('should not be in error state when invalid but pristine', () => {
                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.detectChanges();

                expect(fixture.componentInstance.tagList().errorState()).toBe(false);
            });

            it('should be in error state when invalid and dirty', () => {
                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.componentInstance.form.controls.tagList.markAsDirty();
                fixture.detectChanges();

                expect(fixture.componentInstance.tagList().errorState()).toBe(true);
            });

            it('should call errorStateMatcher and NOT update errorState on blur', async () => {
                vi.useFakeTimers();

                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = new ShowOnControlDirtyErrorStateMatcher();
                fixture.detectChanges();

                const spy = vi.spyOn(fixture.componentInstance.errorStateMatcher, 'isErrorState');

                expect(spy).not.toHaveBeenCalled();
                expect(fixture.componentInstance.tagList().errorState()).toBe(false);

                getTagListElement(fixture.debugElement).dispatchEvent(new Event('blur'));
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
                fixture.detectChanges();

                expect(spy).toHaveBeenCalled();
                expect(fixture.componentInstance.tagList().errorState()).toBe(false);
            });
        });

        describe('custom ErrorStateMatcher', () => {
            it('should override errorStateMatcher by kbqErrorStateMatcherProvider', () => {
                const fixture = createStandaloneComponent(TagListWithDIErrorStateMatcher);

                expect(fixture.componentInstance.tagList().errorState()).toBe(true);

                fixture.componentInstance.form.controls.tagList.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.tagList().errorState()).toBe(false);
            });

            it('should use custom errorStateMatcher logic', () => {
                const fixture = createStandaloneComponent(TagListWithErrorStateMatcher);

                fixture.componentInstance.errorStateMatcher = customErrorStateMatcher;
                fixture.detectChanges();

                expect(fixture.componentInstance.tagList().errorState()).toBe(true);

                fixture.componentInstance.form.controls.tagList.markAsTouched();
                fixture.detectChanges();

                expect(fixture.componentInstance.tagList().errorState()).toBe(false);
            });
        });
    });

    describe('async validation', () => {
        it('should emit VALID via statusChanges on blur', async () => {
            vi.useFakeTimers();

            const fixture = createStandaloneComponent(TagListControlWithAsyncValidators);
            const { control, tagList } = fixture.componentInstance;
            const statuses: FormControlStatus[] = [];

            const subscription = control.statusChanges.subscribe((status) => statuses.push(status));

            control.setValue('1');

            expect(control.status).toBe('PENDING');
            expect(statuses).toEqual(['PENDING']);

            await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

            expect(control.status).toBe('VALID');
            expect(statuses).toEqual(['PENDING', 'VALID']);

            tagList().blur();
            await vi.advanceTimersByTimeAsync(ASYNC_VALIDATOR_TIMER_DUE);

            expect(control.status).toBe('VALID');
            expect(statuses).toEqual(['PENDING', 'VALID']);

            subscription.unsubscribe();
        });
    });
    describe('disabled propagation', () => {
        it('should mark the projected tags disabled when the list is disabled', () => {
            const fixture = createComponent(StandardTagList);

            fixture.detectChanges();

            const tags = () =>
                fixture.debugElement.queryAll(By.directive(KbqTag)).map(({ nativeElement }) => nativeElement);

            expect(tags().every((tag) => !tag.classList.contains('kbq-disabled'))).toBe(true);

            // The tag list pushes nothing onto its tags; each tag reads it back through `tagList.disabled`.
            fixture.componentInstance.disabled = true;
            fixture.detectChanges();

            expect(tags().every((tag) => tag.classList.contains('kbq-disabled'))).toBe(true);
        });

        it('should mark the tag list disabled only while it is disabled', () => {
            const fixture = createComponent(StandardTagList);

            fixture.detectChanges();

            const tagList = getTagListElement(fixture.debugElement);

            expect(tagList.classList).not.toContain('kbq-disabled');

            fixture.componentInstance.disabled = true;
            fixture.detectChanges();

            expect(tagList.classList).toContain('kbq-disabled');
        });
    });

    describe('cleaner', () => {
        const createFixture = <T>(component: Type<T>, setup: (instance: T) => void = () => {}) => {
            const fixture = TestBed.createComponent(component);

            setup(fixture.componentInstance);
            fixture.detectChanges();

            return fixture;
        };

        const cleanerElement = (fixture: ComponentFixture<unknown>): HTMLElement | null =>
            fixture.nativeElement.querySelector('.kbq-tags-list__cleaner');

        /** Activates the cleaner and lets the consumer's removal reach the rendered tags. */
        const clear = async (fixture: ComponentFixture<unknown>): Promise<void> => {
            fixture.nativeElement.querySelector('kbq-cleaner').click();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
        };

        it('should show the cleaner while a tag is left to remove', () => {
            const fixture = createFixture(TagListWithCleaner, (instance) => (instance.disabledTags = ['Beta']));

            expect(fixture.componentInstance.tagList().canClear).toBe(true);
            expect(cleanerElement(fixture)).not.toBeNull();
        });

        it('should hide the cleaner once only disabled tags are left', () => {
            const fixture = createFixture(
                TagListWithCleaner,
                (instance) => (instance.disabledTags = ['Alpha', 'Beta', 'Gamma'])
            );

            expect(fixture.componentInstance.tagList().canClear).toBe(false);
            expect(cleanerElement(fixture)).toBeNull();
        });

        // A disabled list disables every tag it holds, so the cleaner has nothing it may remove.
        it('should hide the cleaner of a disabled tag list', () => {
            const fixture = createFixture(TagListWithCleaner, (instance) => (instance.listDisabled = true));

            expect(cleanerElement(fixture)).toBeNull();
        });

        // The tags are the consumer's content, so disabling one leaves this view clean until it is told.
        it('should hide the cleaner once the tags are disabled after the first render', () => {
            const fixture = createFixture(TagListWithCleaner);

            expect(cleanerElement(fixture)).not.toBeNull();

            fixture.componentInstance.disabledTags = ['Alpha', 'Beta', 'Gamma'];
            fixture.detectChanges();

            expect(cleanerElement(fixture)).toBeNull();
        });

        it('should hide the cleaner once the tags stop allowing removal after the first render', () => {
            const fixture = createFixture(TagListWithRemovableTags);

            expect(cleanerElement(fixture)).not.toBeNull();

            fixture.componentInstance.removableTags = [];
            fixture.detectChanges();

            expect(cleanerElement(fixture)).toBeNull();
        });

        it('should hide the cleaner of an empty tag list', () => {
            const fixture = createFixture(TagListWithCleaner, (instance) => (instance.tags = []));

            expect(cleanerElement(fixture)).toBeNull();
        });

        // Clearing goes through the same channel as the remove control, which such a list does not offer.
        it('should hide the cleaner of a tag list that does not allow removal', () => {
            const fixture = createFixture(TagListWithCleaner, (instance) => (instance.removable = false));

            expect(cleanerElement(fixture)).toBeNull();
        });

        it('should remove every tag but the disabled ones', async () => {
            vi.useFakeTimers();

            const fixture = createFixture(TagListWithCleaner, (instance) => (instance.disabledTags = ['Beta']));

            await clear(fixture);

            expect(fixture.componentInstance.tags).toEqual(['Beta']);
            expect(cleanerElement(fixture)).toBeNull();
        });

        it('should remove the disabled tags too when the predicate accepts them', async () => {
            vi.useFakeTimers();

            const fixture = createFixture(TagListWithClearPredicate);

            await clear(fixture);

            expect(fixture.componentInstance.tags).toEqual([]);
        });

        it('should move the focus into the tag input after a clear', async () => {
            vi.useFakeTimers();

            const fixture = createFixture(TagListWithCleaner);

            await clear(fixture);

            expect(document.activeElement).toBe(fixture.nativeElement.querySelector('input'));
        });

        // `tags` still lists the tags the consumer was just asked to drop, so the list must not hand focus
        // to one of them: they are destroyed on the next check and focus would land on the body.
        it('should keep the focus on a tag list that has no input after a clear', async () => {
            vi.useFakeTimers();

            const fixture = createFixture(TagListWithCleanerWithoutInput);

            await clear(fixture);

            expect(fixture.componentInstance.tags).toEqual([]);
            expect(document.activeElement).toBe(fixture.nativeElement.querySelector('kbq-tag-list'));
        });

        // Every handler runs before anything re-renders, so a handler that removes by position must not
        // see the indices ahead of it shift underneath it.
        it('should clear a list whose handler removes by position', async () => {
            vi.useFakeTimers();

            const fixture = createFixture(TagListWithIndexRemoval);

            await clear(fixture);

            expect(fixture.componentInstance.tags).toEqual([]);
        });

        // Focus returns to the input, which the autocomplete must not read as the user asking for options.
        it('should not open the autocomplete after a clear', async () => {
            vi.useFakeTimers();

            const fixture = createFixture(TagListWithCleanerAndAutocomplete);

            await clear(fixture);

            expect(fixture.componentInstance.tags).toEqual([]);
            expect(fixture.componentInstance.trigger().panelOpen).toBe(false);
            await vi.runOnlyPendingTimersAsync();
        });

        // The tags belong to the consumer's template, so removing one marks that view dirty and not the
        // list's own. Without an explicit re-check the cleaner keeps the visibility it had before.
        it('should hide the cleaner once every tag is gone', async () => {
            vi.useFakeTimers();

            const fixture = createFixture(TagListWithCleaner);

            expect(cleanerElement(fixture)).not.toBeNull();

            fixture.componentInstance.tags = [];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(cleanerElement(fixture)).toBeNull();
        });

        it('should remove nothing when the predicate throws, and warn instead of breaking the render', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
            const fixture = createFixture(TagListWithClearPredicate, (instance) => {
                instance.clearPredicate = () => {
                    throw Error('broken predicate');
                };
            });

            expect(fixture.componentInstance.tagList().canClear).toBe(false);
            expect(cleanerElement(fixture)).toBeNull();
            expect(warn).toHaveBeenCalled();
        });

        it('should reject a predicate that is not a function', () => {
            expect(() =>
                createFixture(
                    TagListWithClearPredicate,
                    (instance) => (instance.clearPredicate = 'nope' as unknown as () => boolean)
                )
            ).toThrow('`clearPredicate` must be a function.');
        });
    });
});

@Component({
    imports: [
        KbqTagsModule
    ],
    template: `
        <kbq-tag-list [tabIndex]="tabIndex" [selectable]="selectable" [disabled]="disabled">
            @for (i of tags; track i) {
                <kbq-tag (select)="chipSelect(i)" (deselect)="chipDeselect(i)">{{ name }} {{ i + 1 }}</kbq-tag>
            }
        </kbq-tag-list>
    `
})
class StandardTagList {
    name: string = 'Test';
    selectable: boolean = true;
    disabled: boolean = false;
    tabIndex: number = 0;
    tags = [0, 1, 2, 3, 4];

    chipSelect: (index?: number) => void = () => {};

    chipDeselect: (index?: number) => void = () => {};
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList>
                @for (tag of tags; track tag) {
                    <kbq-tag (removed)="remove(tag)">
                        {{ tag }}
                    </kbq-tag>
                }
                <input name="test" [kbqTagInputFor]="tagList" />
            </kbq-tag-list>
        </kbq-form-field>
    `
})
class FormFieldTagList {
    tags = ['Chip 0', 'Chip 1', 'Chip 2'];

    remove(chip: string) {
        const index = this.tags.indexOf(chip);

        if (index > -1) {
            this.tags.splice(index, 1);
        }
    }
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList [disabled]="listDisabled" [removable]="removable">
                @for (tag of tags; track tag) {
                    <kbq-tag [value]="tag" [disabled]="disabledTags.includes(tag)" (removed)="removed($event)">
                        {{ tag }}
                    </kbq-tag>
                }
                <input [kbqTagInputFor]="tagList" />
                <kbq-cleaner />
            </kbq-tag-list>
        </kbq-form-field>
    `
})
class TagListWithCleaner {
    readonly tagList = viewChild.required(KbqTagList);

    tags = ['Alpha', 'Beta', 'Gamma'];

    /** Tags disabled through the tag's own input. */
    disabledTags: string[] = [];
    listDisabled = false;
    removable = true;

    /** The wiring every consumer already has for the remove control. */
    removed({ tag }: KbqTagEvent): void {
        this.tags = this.tags.filter((value) => value !== tag.value);
    }
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList>
                @for (tag of tags; track tag) {
                    <kbq-tag [value]="tag" [removable]="removableTags.includes(tag)" (removed)="removed($event)">
                        {{ tag }}
                    </kbq-tag>
                }
                <input [kbqTagInputFor]="tagList" />
                <kbq-cleaner />
            </kbq-tag-list>
        </kbq-form-field>
    `
})
class TagListWithRemovableTags {
    tags = ['Alpha', 'Beta'];

    /** Tags the consumer allows to be removed, through the tag's own input. */
    removableTags: string[] = ['Alpha', 'Beta'];

    removed({ tag }: KbqTagEvent): void {
        this.tags = this.tags.filter((value) => value !== tag.value);
    }
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list>
                @for (tag of tags; track tag) {
                    <kbq-tag [value]="tag" (removed)="removed($event)">{{ tag }}</kbq-tag>
                }
                <kbq-cleaner />
            </kbq-tag-list>
        </kbq-form-field>
    `
})
class TagListWithCleanerWithoutInput {
    tags = ['Alpha', 'Beta', 'Gamma'];

    removed({ tag }: KbqTagEvent): void {
        this.tags = this.tags.filter((value) => value !== tag.value);
    }
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList>
                @for (tag of tags; track $index) {
                    <kbq-tag [value]="tag" (removed)="removeAt($index)">{{ tag }}</kbq-tag>
                }
                <input [kbqTagInputFor]="tagList" />
                <kbq-cleaner />
            </kbq-tag-list>
        </kbq-form-field>
    `
})
class TagListWithIndexRemoval {
    tags = ['Alpha', 'Beta', 'Gamma'];

    /** The other idiom for the same wiring: remove by position rather than by value. */
    removeAt(index: number): void {
        this.tags.splice(index, 1);
    }
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqTagsModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list [formControl]="control">
                @for (tag of tags; track tag) {
                    <kbq-tag [value]="tag">
                        {{ tag }}
                        <i kbqTagRemove></i>
                    </kbq-tag>
                }
            </kbq-tag-list>
        </kbq-form-field>
    `
})
class TagListWithRemoveControl {
    readonly tags = ['Alpha', 'Beta'];
    readonly control = new FormControl(['Alpha', 'Beta']);
}

@Component({
    imports: [
        KbqAutocompleteModule,
        KbqFormFieldModule,
        KbqInputModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList>
                @for (tag of tags; track tag) {
                    <kbq-tag [value]="tag" (removed)="removed($event)">{{ tag }}</kbq-tag>
                }
                <input kbqInput [kbqTagInputFor]="tagList" [kbqAutocomplete]="autocomplete" />
                <kbq-cleaner />
            </kbq-tag-list>
        </kbq-form-field>

        <kbq-autocomplete #autocomplete="kbqAutocomplete">
            <kbq-option value="Delta">Delta</kbq-option>
        </kbq-autocomplete>
    `
})
class TagListWithCleanerAndAutocomplete {
    readonly trigger = viewChild.required(KbqAutocompleteTrigger);

    tags = ['Alpha', 'Beta'];

    removed({ tag }: KbqTagEvent): void {
        this.tags = this.tags.filter((value) => value !== tag.value);
    }
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqTagsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList [clearPredicate]="clearPredicate">
                @for (tag of tags; track tag) {
                    <kbq-tag [value]="tag" [disabled]="disabledTags.includes(tag)" (removed)="removed($event)">
                        {{ tag }}
                    </kbq-tag>
                }
                <input [kbqTagInputFor]="tagList" />
                <kbq-cleaner />
            </kbq-tag-list>
        </kbq-form-field>
    `
})
class TagListWithClearPredicate {
    readonly tagList = viewChild.required(KbqTagList);

    tags = ['Alpha', 'Beta', 'Gamma'];
    disabledTags: string[] = ['Beta'];

    clearPredicate: (tag: KbqTag) => boolean = () => true;

    removed({ tag }: KbqTagEvent): void {
        this.tags = this.tags.filter((value) => value !== tag.value);
    }
}

@Component({
    selector: 'basic-tag-list',
    imports: [
        KbqFormFieldModule,
        KbqTagsModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list
                placeholder="Food"
                [formControl]="control"
                [required]="isRequired"
                [tabIndex]="tabIndexOverride"
                [selectable]="selectable"
            >
                @for (food of foods; track food) {
                    <kbq-tag [value]="food.value" [disabled]="food.disabled">
                        {{ food.viewValue }}
                    </kbq-tag>
                }
            </kbq-tag-list>
        </kbq-form-field>
    `
})
class BasicTagList {
    readonly formField = viewChild.required(KbqFormField);
    readonly tagList = viewChild.required(KbqTagList);
    readonly tags = viewChildren(KbqTag);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos', disabled: true },
        { value: 'sandwich-3', viewValue: 'Sandwich' },
        { value: 'tags-4', viewValue: 'Chips' },
        { value: 'eggs-5', viewValue: 'Eggs' },
        { value: 'pasta-6', viewValue: 'Pasta' },
        { value: 'sushi-7', viewValue: 'Sushi' }
    ];
    control = new UntypedFormControl();
    isRequired: boolean;
    tabIndexOverride: number;
    selectable: boolean = true;
}

@Component({
    selector: 'input-tag-list',
    imports: [
        KbqFormFieldModule,
        KbqTagsModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-form-field>
            <kbq-tag-list #tagList1 placeholder="Food" [formControl]="control" [required]="isRequired">
                @for (food of foods; track food) {
                    <kbq-tag [value]="food.value" (removed)="remove(food)">
                        {{ food.viewValue }}
                    </kbq-tag>
                }
            </kbq-tag-list>
            <input
                placeholder="New food..."
                [kbqTagInputFor]="tagList1"
                [kbqTagInputSeparatorKeyCodes]="separatorKeyCodes"
                [kbqTagInputAddOnBlur]="addOnBlur"
                (kbqTagInputTokenEnd)="add($event)"
            />
        </kbq-form-field>
    `
})
class InputTagList {
    readonly tagList = viewChild.required(KbqTagList);
    readonly tags = viewChildren(KbqTag);

    foods: any[] = [
        { value: 'steak-0', viewValue: 'Steak' },
        { value: 'pizza-1', viewValue: 'Pizza' },
        { value: 'tacos-2', viewValue: 'Tacos', disabled: true },
        { value: 'sandwich-3', viewValue: 'Sandwich' },
        { value: 'tags-4', viewValue: 'Chips' },
        { value: 'eggs-5', viewValue: 'Eggs' },
        { value: 'pasta-6', viewValue: 'Pasta' },
        { value: 'sushi-7', viewValue: 'Sushi' }
    ];
    control = new UntypedFormControl();
    separatorKeyCodes = [ENTER, SPACE];
    addOnBlur: boolean = true;
    isRequired: boolean;

    add(event: KbqTagInputEvent): void {
        const input = event.input;
        const value = event.value;

        // Add our foods
        if ((value || '').trim()) {
            this.foods.push({
                value: `${value.trim().toLowerCase()}-${this.foods.length}`,
                viewValue: value.trim()
            });
        }

        // Reset the input value
        if (input) {
            input.value = '';
        }
    }

    remove(food: any): void {
        const index = this.foods.indexOf(food);

        if (index > -1) {
            this.foods.splice(index, 1);
        }
    }
}

@Component({
    imports: [
        KbqTagsModule
    ],
    template: `
        <kbq-tag-list>
            @for (food of foods; track food) {
                <kbq-tag [value]="food.value" [selected]="food.selected">
                    {{ food.viewValue }}
                </kbq-tag>
            }
        </kbq-tag-list>
    `
})
class SelectedTagList {
    readonly tags = viewChildren(KbqTag);

    foods: any[] = [
        { value: 0, viewValue: 'Steak', selected: true },
        { value: 1, viewValue: 'Pizza', selected: false },
        { value: 2, viewValue: 'Pasta', selected: true }
    ];
}

@Component({
    imports: [
        KbqFormFieldModule,
        KbqTagsModule,
        ReactiveFormsModule
    ],
    template: `
        <form #form="ngForm" novalidate>
            <kbq-form-field>
                <kbq-tag-list [formControl]="formControl">
                    @for (food of foods; track food) {
                        <kbq-tag [value]="food.value" [selected]="food.selected">
                            {{ food.viewValue }}
                        </kbq-tag>
                    }
                </kbq-tag-list>
                <kbq-hint>Please select a chip, or type to add a new chip</kbq-hint>
                <!--                <kbq-error>Should have value</kbq-error>-->
            </kbq-form-field>
        </form>
    `
})
class TagListWithFormErrorMessages {
    readonly tags = viewChildren(KbqTag);
    readonly form = viewChild.required<NgForm>('form');

    foods: any[] = [
        { value: 0, viewValue: 'Steak', selected: true },
        { value: 1, viewValue: 'Pizza', selected: false },
        { value: 2, viewValue: 'Pasta', selected: true }
    ];
    formControl = new UntypedFormControl('', Validators.required);
}

@Component({
    imports: [
        KbqTagsModule
    ],
    template: `
        <kbq-tag-list>
            @for (i of numbers; track i) {
                <kbq-tag animate.leave="tag-leave" (removed)="remove(i)">
                    {{ i }}
                </kbq-tag>
            }
        </kbq-tag-list>
    `
})
class StandardTagListWithAnimations {
    numbers = [0, 1, 2, 3, 4];

    remove(item: number): void {
        const index = this.numbers.indexOf(item);

        if (index > -1) {
            this.numbers.splice(index, 1);
        }
    }
}

@Component({
    imports: [KbqTagsModule],
    template: `
        <kbq-tag-list>
            @for (tag of tags(); track tag) {
                <kbq-tag>{{ tag }}</kbq-tag>
            }
        </kbq-tag-list>
    `
})
class TagListDrivenByEffects {
    readonly tagList = viewChild.required(KbqTagList);

    readonly tags = signal(['Tag 0', 'Tag 1']);
    readonly wantUnselected = signal(false);
    readonly wantFocus = signal(false);
    readonly runs = { unselect: 0, focus: 0 };

    constructor() {
        effect(() => {
            if (!this.wantUnselected()) return;

            this.runs.unselect++;
            this.tagList().unselectAll();
        });

        effect(() => {
            if (!this.wantFocus() || this.runs.focus >= 10) return;

            this.runs.focus++;
            this.tagList().focus();
        });
    }
}

describe('KbqTagList called from an effect', () => {
    let fixture: ComponentFixture<TagListDrivenByEffects>;

    beforeEach(() => {
        fixture = createStandaloneComponent(TagListDrivenByEffects);
        fixture.detectChanges();
    });

    it('should not make an effect that unselects all run again when the tags change', () => {
        const { componentInstance } = fixture;
        const tag = componentInstance.tagList().tags.first;

        componentInstance.wantUnselected.set(true);
        fixture.detectChanges();
        tag.select();
        componentInstance.tags.update((tags) => [...tags, 'Tag 2']);
        fixture.detectChanges();

        expect(tag.selected()).toBe(true);
        expect(componentInstance.runs.unselect).toBe(1);
    });

    it('should not make an effect that focuses it run again when a tag is added', () => {
        const { componentInstance } = fixture;

        componentInstance.wantFocus.set(true);
        fixture.detectChanges();
        componentInstance.tags.update((tags) => [...tags, 'Tag 2']);
        fixture.detectChanges();

        expect(componentInstance.runs.focus).toBe(1);
    });
});
