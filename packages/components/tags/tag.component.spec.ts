import { FocusMonitor } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { BACKSPACE, DELETE, ENTER, ESCAPE, F2, SPACE } from '@angular/cdk/keycodes';
import {
    ChangeDetectionStrategy,
    Component,
    type DebugElement,
    effect,
    model,
    type Provider,
    signal,
    type Type,
    viewChild
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Subject } from 'rxjs';
import { createKeyboardEvent, dispatchFakeEvent, dispatchKeyboardEvent } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import {
    KbqTag,
    KbqTagEditInput,
    KbqTagEditSubmit,
    type KbqTagEvent,
    KbqTagRemove,
    type KbqTagSelectionChange,
    KbqTagSuffix
} from './tag.component';
import { KbqTagsModule } from './tag.module';
import { KbqTagList } from './tag-list.component';

const createComponent = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component],
        providers
    });
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

const getTagElement = (debugElement: DebugElement): HTMLElement => {
    return debugElement.query(By.directive(KbqTag)).nativeElement;
};

const isTagSelected = (debugElement: DebugElement): boolean => {
    return getTagElement(debugElement).classList.contains('kbq-selected');
};

const isTagFocused = (debugElement: DebugElement): boolean => {
    return getTagElement(debugElement).classList.contains('cdk-focused');
};

const isTagSelectable = (debugElement: DebugElement): boolean => {
    return getTagElement(debugElement).classList.contains('kbq-tag_selectable');
};

const isTagEditing = (debugElement: DebugElement): boolean => {
    return getTagElement(debugElement).classList.contains('kbq-tag_editing');
};

const getTagEditInputElement = (debugElement: DebugElement): HTMLInputElement => {
    return debugElement.query(By.directive(KbqTagEditInput)).nativeElement;
};

const getTagEditSubmitElement = (debugElement: DebugElement): HTMLElement => {
    return debugElement.query(By.directive(KbqTagEditSubmit)).nativeElement;
};

const getFocusMonitor = () => TestBed.inject(FocusMonitor);

const getTagRemoveElement = (debugElement: DebugElement): HTMLElement => {
    return debugElement.query(By.directive(KbqTagRemove))?.nativeElement;
};

@Component({
    selector: 'test-tag',
    imports: [KbqTagsModule, FormsModule],
    template: `
        <kbq-tag
            [value]="value()"
            [selectable]="selectable()"
            [selected]="selected()"
            [disabled]="disabled()"
            [removable]="removable()"
            [editable]="editable()"
            [preventEditSubmit]="preventEditSubmit()"
            (selectionChange)="selectionChange($event)"
            (removed)="removedChange($event)"
            (editChange)="editChange($event)"
        >
            {{ value() }}
            <i kbqTagRemove></i>
            <input kbqTagEditInput [(ngModel)]="value" />
            <i kbqTagEditSubmit></i>
        </kbq-tag>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TestTag {
    readonly value = model('Tag');
    readonly selectable = model(false);
    readonly disabled = model(false);
    readonly selected = model(false);
    readonly removable = model(true);
    readonly editable = model(true);
    readonly preventEditSubmit = model(false);

    readonly tag = viewChild.required(KbqTag);

    readonly selectionChange = vi.fn();
    readonly removedChange = vi.fn();
    readonly editChange = vi.fn();
}

@Component({
    selector: 'test-tag',
    imports: [KbqTagsModule, FormsModule],
    template: `
        <kbq-tag-list>
            <kbq-tag
                [value]="value()"
                [selected]="selected()"
                [disabled]="disabled()"
                [removable]="removable()"
                [editable]="editable()"
                [preventEditSubmit]="preventEditSubmit()"
                (selectionChange)="selectionChange($event)"
                (removed)="removedChange($event)"
                (editChange)="editChange($event)"
            >
                {{ value() }}
                <i kbqTagRemove></i>
                <input kbqTagEditInput [(ngModel)]="value" />
                <i kbqTagEditSubmit></i>
            </kbq-tag>
        </kbq-tag-list>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TestTagInsideTagList {
    readonly value = model('Tag');
    readonly disabled = model(false);
    readonly selected = model(false);
    readonly removable = model(true);
    readonly editable = model(true);
    readonly preventEditSubmit = model(false);

    readonly tag = viewChild.required(KbqTag);

    readonly selectionChange = vi.fn();
    readonly removedChange = vi.fn();
    readonly editChange = vi.fn();
}

describe(KbqTag.name, () => {
    let fixture: ComponentFixture<any>;
    let tagDebugElement: DebugElement;
    let tagNativeElement: HTMLElement;
    let tagInstance: KbqTag;

    const dir = 'ltr';

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqTagsModule, BasicTag, SingleTag],
            providers: [
                {
                    provide: Directionality,
                    useFactory: () => ({
                        value: dir,
                        change: new Subject()
                    })
                }
            ]
        }).compileComponents();
    });

    describe('KbqBasicTag', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(BasicTag);
            fixture.detectChanges();

            tagDebugElement = fixture.debugElement.query(By.directive(KbqTag));
            tagNativeElement = tagDebugElement.nativeElement;
            tagInstance = tagDebugElement.injector.get<KbqTag>(KbqTag);

            document.body.appendChild(tagNativeElement);
        });

        afterEach(() => {
            document.body.removeChild(tagNativeElement);
        });

        it('adds the `kbq-basic-tag` class', () => {
            expect(tagNativeElement.classList).toContain('kbq-tag');
            expect(tagNativeElement.classList).toContain('kbq-basic-tag');
        });
    });

    describe('KbqTag', () => {
        let testComponent: SingleTag;

        beforeEach(() => {
            fixture = TestBed.createComponent(SingleTag);
            fixture.detectChanges();

            tagDebugElement = fixture.debugElement.query(By.directive(KbqTag));
            tagNativeElement = tagDebugElement.nativeElement;
            tagInstance = tagDebugElement.injector.get<KbqTag>(KbqTag);
            testComponent = fixture.debugElement.componentInstance;

            document.body.appendChild(tagNativeElement);
        });

        afterEach(() => {
            document.body.removeChild(tagNativeElement);
        });

        describe('basic behaviors', () => {
            it('adds the `kbq-tag` class', () => {
                expect(tagNativeElement.classList).toContain('kbq-tag');
            });

            it('does not add the `kbq-basic-tag` class', () => {
                expect(tagNativeElement.classList).not.toContain('kbq-basic-tag');
            });

            it('emits focus only once for multiple clicks', async () => {
                let counter = 0;

                tagInstance.onFocus.subscribe(() => {
                    counter++;
                });

                tagNativeElement.focus();
                tagNativeElement.focus();
                await fixture.whenStable();

                expect(counter).toBe(1);
            });

            it('emits destroy on destruction', () => {
                const tagDestroySpyFn = vi.spyOn(testComponent, 'tagDestroy');

                // Force a destroy callback
                testComponent.shouldShow = false;
                fixture.detectChanges();

                expect(tagDestroySpyFn).toHaveBeenCalledTimes(1);
            });

            it('allows color customization', () => {
                expect(tagNativeElement.classList).toContain('kbq-primary');

                testComponent.color = 'error';
                fixture.detectChanges();

                expect(tagNativeElement.classList).not.toContain('kbq-primary');
                expect(tagNativeElement.classList).toContain('kbq-error');
            });

            it('allows selection', () => {
                const tagSelectionChangeSpyFn = vi.spyOn(testComponent, 'tagSelectionChange');

                expect(tagNativeElement.classList).not.toContain('kbq-selected');

                testComponent.selected = true;
                fixture.detectChanges();

                expect(tagNativeElement.classList).toContain('kbq-selected');
                expect(tagSelectionChangeSpyFn).toHaveBeenCalledWith({
                    source: tagInstance,
                    isUserInput: false,
                    selected: true
                });
            });

            it('allows removal', () => {
                const tagRemoveSpyFn = vi.spyOn(testComponent, 'tagRemove');

                tagInstance.remove();
                fixture.detectChanges();

                expect(tagRemoveSpyFn).toHaveBeenCalledWith({ tag: tagInstance });
            });

            it('should not prevent the default click action', () => {
                const event = dispatchFakeEvent(tagNativeElement, 'click');

                fixture.detectChanges();

                expect(event.defaultPrevented).toBe(false);
            });

            it('should prevent the default click action when the tag is disabled', () => {
                tagInstance.disabled = true;
                fixture.detectChanges();

                const event = dispatchFakeEvent(tagNativeElement, 'click');

                fixture.detectChanges();

                expect(event.defaultPrevented).toBe(true);
            });

            it('should not dispatch `selectionChange` event when deselecting a non-selected tag', () => {
                tagInstance.deselect();

                const spy = vi.fn();
                const subscription = tagInstance.selectionChange.subscribe(spy);

                tagInstance.deselect();

                expect(spy).not.toHaveBeenCalled();
                subscription.unsubscribe();
            });

            it('should not dispatch `selectionChange` event when selecting a selected tag', () => {
                tagInstance.select();

                const spy = vi.fn();
                const subscription = tagInstance.selectionChange.subscribe(spy);

                tagInstance.select();

                expect(spy).not.toHaveBeenCalled();
                subscription.unsubscribe();
            });

            it('should not dispatch `selectionChange` event when selecting a selected tag via user interaction', () => {
                tagInstance.select();

                const spy = vi.fn();
                const subscription = tagInstance.selectionChange.subscribe(spy);

                tagInstance.selectViaInteraction();

                expect(spy).not.toHaveBeenCalled();
                subscription.unsubscribe();
            });

            it('should dispatch `selectionChange` when the [selected] binding changes', () => {
                const spy = vi.fn();
                const subscription = tagInstance.selectionChange.subscribe(spy);

                testComponent.selected = true;
                fixture.detectChanges();

                // The tag list listens to this event. A `linkedSignal` would reset to the new binding without
                // going through `setSelectedState()`, so the list would never hear about it.
                expect(tagInstance.selected()).toBe(true);
                expect(spy).toHaveBeenCalledTimes(1);
                expect(spy).toHaveBeenCalledWith(expect.objectContaining({ selected: true, isUserInput: false }));
                subscription.unsubscribe();
            });

            it('should not dispatch `selectionChange` when the binding matches the current state', () => {
                tagInstance.selectViaInteraction();
                fixture.detectChanges();

                const spy = vi.fn();
                const subscription = tagInstance.selectionChange.subscribe(spy);

                testComponent.selected = true;
                fixture.detectChanges();

                expect(tagInstance.selected()).toBe(true);
                expect(spy).not.toHaveBeenCalled();
                subscription.unsubscribe();
            });

            it('should keep a selection made by interaction when another input changes', () => {
                tagInstance.selectViaInteraction();
                fixture.detectChanges();

                // `ngOnChanges` fires for this input too. Re-applying the unchanged `[selected]="false"` then would
                // quietly undo the user's selection.
                testComponent.removable = false;
                fixture.detectChanges();

                expect(tagInstance.selected()).toBe(true);
            });
        });

        describe('keyboard behavior', () => {
            describe('when removable is true', () => {
                beforeEach(() => {
                    testComponent.removable = true;
                    fixture.detectChanges();
                });

                it('DELETE emits the (removed) event', () => {
                    const DELETE_EVENT = createKeyboardEvent('keydown', DELETE) as KeyboardEvent;

                    const tagRemoveSpyFn = vi.spyOn(testComponent, 'tagRemove');

                    // Use the delete to remove the tag
                    tagInstance.handleKeydown(DELETE_EVENT);
                    fixture.detectChanges();

                    expect(tagRemoveSpyFn).toHaveBeenCalled();
                });

                it('BACKSPACE emits the (removed) event', () => {
                    const BACKSPACE_EVENT = createKeyboardEvent('keydown', BACKSPACE) as KeyboardEvent;

                    const tagRemoveSpyFn = vi.spyOn(testComponent, 'tagRemove');

                    // Use the delete to remove the tag
                    tagInstance.handleKeydown(BACKSPACE_EVENT);
                    fixture.detectChanges();

                    expect(tagRemoveSpyFn).toHaveBeenCalled();
                });
            });

            describe('when removable is false', () => {
                beforeEach(() => {
                    testComponent.removable = false;
                    fixture.detectChanges();
                });

                it('DELETE does not emit the (removed) event', () => {
                    const DELETE_EVENT = createKeyboardEvent('keydown', DELETE) as KeyboardEvent;

                    const tagRemoveSpyFn = vi.spyOn(testComponent, 'tagRemove');

                    // Use the delete to remove the tag
                    tagInstance.handleKeydown(DELETE_EVENT);
                    fixture.detectChanges();

                    expect(tagRemoveSpyFn).not.toHaveBeenCalled();
                });

                it('BACKSPACE does not emit the (removed) event', () => {
                    const BACKSPACE_EVENT = createKeyboardEvent('keydown', BACKSPACE) as KeyboardEvent;

                    const tagRemoveSpyFn = vi.spyOn(testComponent, 'tagRemove');

                    // Use the delete to remove the tag
                    tagInstance.handleKeydown(BACKSPACE_EVENT);
                    fixture.detectChanges();

                    expect(tagRemoveSpyFn).not.toHaveBeenCalled();
                });
            });

            it('should make disabled tags non-focusable', () => {
                expect(tagNativeElement.getAttribute('tabindex')).toBe('-1');

                testComponent.disabled = true;
                fixture.detectChanges();

                expect(tagNativeElement.getAttribute('tabindex')).toBeFalsy();
            });
        });
    });

    it('should start editing on double click', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        expect(isTagEditing(debugElement)).toBeFalsy();

        tag.dispatchEvent(new MouseEvent('dblclick'));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();
    });

    it('should start editing on ENTER press', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        expect(isTagEditing(debugElement)).toBeFalsy();

        tag.focus();
        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: ENTER }));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();
    });

    it('should start editing on F2 press', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        expect(isTagEditing(debugElement)).toBeFalsy();

        tag.focus();
        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: F2 }));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();
    });

    it('should emit KbqTagEditChange event when editing starts', () => {
        const { debugElement, componentInstance } = createComponent(TestTag);
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new MouseEvent('dblclick'));

        expect(componentInstance.editChange).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'start', reason: 'dblclick' })
        );
    });

    it('should cancel editing on ESCAPE press', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new MouseEvent('dblclick'));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();

        getTagEditInputElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: ESCAPE }));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeFalsy();
    });

    it('should cancel editing on blur', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new MouseEvent('dblclick'));
        // dblclick in tests does not focus the tag, so we need to use FocusMonitor to simulate real user behavior
        getFocusMonitor().focusVia(tag, 'mouse');
        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();

        getTagEditInputElement(debugElement).dispatchEvent(new Event('blur'));
        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeFalsy();
    });

    it('should emit KbqTagEditChange event when editing cancelled', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new MouseEvent('dblclick'));
        // dblclick in tests does not focus the tag, so we need to use FocusMonitor to simulate real user behavior
        getFocusMonitor().focusVia(tag, 'mouse');
        await fixture.whenStable();

        getTagEditInputElement(debugElement).dispatchEvent(new Event('blur'));
        await fixture.whenStable();

        expect(componentInstance.editChange).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'cancel', reason: 'blur' })
        );
    });

    it('should submit editing on ENTER press', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new MouseEvent('dblclick'));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();

        getTagEditInputElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: ENTER }));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeFalsy();
    });

    it('should submit editing on kbqEditSubmit click', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new MouseEvent('dblclick'));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();

        getTagEditSubmitElement(debugElement).dispatchEvent(new MouseEvent('click'));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeFalsy();
    });

    it('should prevent submit editing by preventEditSubmit property', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;
        const tag = getTagElement(debugElement);

        expect(isTagEditing(debugElement)).toBeFalsy();

        componentInstance.preventEditSubmit.set(true);
        fixture.detectChanges();

        tag.dispatchEvent(new MouseEvent('dblclick'));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();

        getTagEditInputElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: ENTER }));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();
    });

    it('should emit KbqTagEditChange event when editing submitted', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        getTagElement(debugElement).dispatchEvent(new MouseEvent('dblclick'));

        await fixture.whenStable();

        getTagEditInputElement(debugElement).dispatchEvent(new KeyboardEvent('keydown', { keyCode: ENTER }));

        await fixture.whenStable();

        expect(componentInstance.editChange).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'submit', reason: 'enter' })
        );
    });

    it('should stay editable when pressing BACKSPACE/SPACE/DELETE keys', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        expect(isTagEditing(debugElement)).toBeFalsy();

        tag.dispatchEvent(new MouseEvent('dblclick'));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();

        const input = getTagEditInputElement(debugElement);

        input.dispatchEvent(new KeyboardEvent('keydown', { keyCode: BACKSPACE }));
        input.dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));
        input.dispatchEvent(new KeyboardEvent('keydown', { keyCode: DELETE }));

        await fixture.whenStable();

        expect(isTagEditing(debugElement)).toBeTruthy();
    });

    it('should add "cdk-keyboard-focused" class when editing', async () => {
        const fixture = createComponent(TestTag);
        const tag = getTagElement(fixture.debugElement);

        expect(tag.classList.contains('cdk-keyboard-focused')).toBeFalsy();

        tag.dispatchEvent(new MouseEvent('dblclick'));

        await fixture.whenStable();

        expect(tag.classList.contains('cdk-keyboard-focused')).toBeTruthy();
    });

    it('should select tag in tag-list on Ctrl + click', async () => {
        const fixture = createComponent(TestTagInsideTagList);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new MouseEvent('click', { ctrlKey: true }));

        await fixture.whenStable();

        expect(isTagSelected(debugElement)).toBeTruthy();
    });

    it('should select tag by selected attribute', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        expect(isTagSelected(debugElement)).toBeFalsy();

        componentInstance.selected.set(true);
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeTruthy();
    });

    it('should NOT select tag when it is disabled', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        expect(isTagSelected(debugElement)).toBeFalsy();

        componentInstance.disabled.set(true);
        fixture.detectChanges();

        componentInstance.tag().select();
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeFalsy();
    });

    it('should select tag by select() method', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        componentInstance.selectable.set(true);
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeFalsy();

        componentInstance.tag().select();
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeTruthy();
    });

    it('should DEselect tag by deselect() method', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        componentInstance.selectable.set(true);
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeFalsy();

        componentInstance.selected.set(true);
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeTruthy();

        componentInstance.tag().deselect();
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeFalsy();
    });

    it('should toggle tag selection by toggleSelected() method', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        componentInstance.selectable.set(true);
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeFalsy();

        componentInstance.tag().toggleSelected();
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeTruthy();
    });

    it('should select tag in tag-list on Cmd + click', async () => {
        const fixture = createComponent(TestTagInsideTagList);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new MouseEvent('click', { metaKey: true }));

        await fixture.whenStable();

        expect(isTagSelected(debugElement)).toBeTruthy();
    });

    it('should select tag in tag-list on Shift + click', async () => {
        const fixture = createComponent(TestTagInsideTagList);
        const { debugElement } = fixture;
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        await fixture.whenStable();

        expect(isTagSelected(debugElement)).toBeTruthy();
    });

    it('should NOT select tag on Shift/Cmd/Ctrl + click', () => {
        const { debugElement } = createComponent(TestTag);
        const tag = getTagElement(debugElement);

        expect(isTagSelected(debugElement)).toBeFalsy();

        tag.dispatchEvent(new MouseEvent('click', { shiftKey: true }));

        expect(isTagSelected(debugElement)).toBeFalsy();

        tag.dispatchEvent(new MouseEvent('click', { metaKey: true }));

        expect(isTagSelected(debugElement)).toBeFalsy();

        tag.dispatchEvent(new MouseEvent('click', { ctrlKey: true }));

        expect(isTagSelected(debugElement)).toBeFalsy();
    });

    it('should toggle selection on click for standalone selectable tag', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        componentInstance.selectable.set(true);
        fixture.detectChanges();

        const tag = getTagElement(debugElement);

        expect(isTagSelected(debugElement)).toBeFalsy();

        getFocusMonitor().focusVia(tag, 'mouse');
        await fixture.whenStable();

        expect(isTagSelected(debugElement)).toBeFalsy();

        tag.dispatchEvent(new MouseEvent('click'));
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeTruthy();

        tag.dispatchEvent(new MouseEvent('click'));
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeFalsy();
    });

    it('should emit KbqTagSelectionChange event on click for standalone selectable tag', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        componentInstance.selectable.set(true);
        fixture.detectChanges();

        const tag = getTagElement(debugElement);

        getFocusMonitor().focusVia(tag, 'mouse');
        await fixture.whenStable();

        tag.dispatchEvent(new MouseEvent('click'));

        expect(componentInstance.selectionChange).toHaveBeenCalledWith(
            expect.objectContaining({ selected: true, isUserInput: true })
        );

        tag.dispatchEvent(new MouseEvent('click'));

        expect(componentInstance.selectionChange).toHaveBeenCalledWith(
            expect.objectContaining({ selected: false, isUserInput: true })
        );
    });

    it('should emit KbqTagSelectionChange event on Ctrl + click', () => {
        const { debugElement, componentInstance } = createComponent(TestTagInsideTagList);

        getTagElement(debugElement).dispatchEvent(new MouseEvent('click', { ctrlKey: true }));

        expect(componentInstance.selectionChange).toHaveBeenCalledWith(
            expect.objectContaining({ selected: true, isUserInput: true })
        );
    });

    it('should be focused by focus() method', () => {
        const { debugElement } = createComponent(TestTag);
        const tag = getTagElement(debugElement);

        expect(isTagFocused(debugElement)).toBeFalsy();

        tag.focus();

        expect(isTagFocused(debugElement)).toBeTruthy();

        tag.blur();

        expect(isTagFocused(debugElement)).toBeFalsy();
    });

    it('should NOT be focused when disabled', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        expect(isTagFocused(debugElement)).toBeFalsy();

        componentInstance.disabled.set(true);
        fixture.detectChanges();

        getTagElement(debugElement).focus();

        expect(isTagFocused(debugElement)).toBeFalsy();
    });

    it('should focus by mouse', () => {
        const { debugElement } = createComponent(TestTag);
        const tag = getTagElement(debugElement);

        expect(isTagFocused(debugElement)).toBeFalsy();

        getFocusMonitor().focusVia(tag, 'mouse');

        expect(isTagFocused(debugElement)).toBeTruthy();

        tag.blur();

        expect(isTagFocused(debugElement)).toBeFalsy();
    });

    it('should focus by keyboard', () => {
        const { debugElement } = createComponent(TestTag);
        const tag = getTagElement(debugElement);

        expect(isTagFocused(debugElement)).toBeFalsy();

        getFocusMonitor().focusVia(tag, 'keyboard');

        expect(isTagFocused(debugElement)).toBeTruthy();

        tag.blur();

        expect(isTagFocused(debugElement)).toBeFalsy();
    });

    it('should remove on DELETE keydown', () => {
        const { debugElement, componentInstance } = createComponent(TestTag);
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: DELETE }));

        expect(componentInstance.removedChange).toHaveBeenCalledTimes(1);
    });

    it('should remove on BACKSPACE keydown', () => {
        const { debugElement, componentInstance } = createComponent(TestTag);
        const tag = getTagElement(debugElement);

        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: BACKSPACE }));

        expect(componentInstance.removedChange).toHaveBeenCalledTimes(1);
    });

    it('should NOT remove on DELETE/BACKSPACE keydown', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;
        const tag = getTagElement(debugElement);

        componentInstance.removable.set(false);
        fixture.detectChanges();

        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: DELETE }));
        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: BACKSPACE }));

        expect(componentInstance.removedChange).toHaveBeenCalledTimes(0);
    });

    it('should NOT remove unfocused on DELETE/BACKSPACE keydown', () => {
        const { componentInstance } = createComponent(TestTag);

        document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: DELETE }));
        document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: BACKSPACE }));

        expect(componentInstance.removedChange).toHaveBeenCalledTimes(0);
    });

    it('should remove on KbqTagRemove click', () => {
        const { debugElement, componentInstance } = createComponent(TestTag);

        getTagRemoveElement(debugElement).click();

        expect(componentInstance.removedChange).toHaveBeenCalledTimes(1);
    });

    it('should hide KbqTagRemove when removable attribute is false', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        expect(getTagRemoveElement(debugElement)).toBeInstanceOf(HTMLElement);

        componentInstance.removable.set(false);
        fixture.detectChanges();

        expect(getTagRemoveElement(debugElement)).toBeUndefined();
    });

    it('should hide KbqTagRemove of a disabled tag', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        expect(getTagRemoveElement(debugElement)).toBeInstanceOf(HTMLElement);

        componentInstance.disabled.set(true);
        fixture.detectChanges();

        expect(getTagRemoveElement(debugElement)).toBeUndefined();
    });

    // The control is no longer rendered, but the projected node outlives the slot it was rendered in.
    it('should NOT remove a disabled tag through KbqTagRemove', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;
        const removeElement = getTagRemoveElement(debugElement);

        componentInstance.disabled.set(true);
        fixture.detectChanges();

        removeElement.click();

        expect(componentInstance.removedChange).toHaveBeenCalledTimes(0);
    });

    it('should toggle tag selection tag on focus/blur', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        componentInstance.selectable.set(true);
        fixture.detectChanges();

        expect(isTagFocused(debugElement)).toBeFalsy();
        expect(isTagSelected(debugElement)).toBeFalsy();

        getTagElement(debugElement).focus();
        await fixture.whenStable();

        expect(isTagFocused(debugElement)).toBeTruthy();
        expect(isTagSelected(debugElement)).toBeTruthy();

        getTagElement(debugElement).blur();
        await fixture.whenStable();

        expect(isTagFocused(debugElement)).toBeFalsy();
        expect(isTagSelected(debugElement)).toBeFalsy();
    });

    it('should toggle tag selection on SPACE keydown', async () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;
        const tag = getTagElement(debugElement);

        componentInstance.selectable.set(true);
        fixture.detectChanges();

        expect(isTagSelected(debugElement)).toBeFalsy();

        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));

        await fixture.whenStable();

        expect(isTagSelected(debugElement)).toBeTruthy();

        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));

        await fixture.whenStable();

        expect(isTagSelected(debugElement)).toBeFalsy();
    });

    it('should emit KbqTagSelectionChange event on SPACE keydown', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;
        const tag = getTagElement(debugElement);

        componentInstance.selectable.set(true);
        fixture.detectChanges();

        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));

        expect(componentInstance.selectionChange).toHaveBeenCalledWith(expect.objectContaining({ selected: true }));

        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));

        expect(componentInstance.selectionChange).toHaveBeenCalledWith(expect.objectContaining({ selected: false }));
    });

    it('should focus tag on SPACE keydown', () => {
        const { debugElement } = createComponent(TestTag);
        const tag = getTagElement(debugElement);

        expect(isTagFocused(debugElement)).toBeFalsy();

        tag.dispatchEvent(new KeyboardEvent('keydown', { keyCode: SPACE }));

        expect(isTagFocused(debugElement)).toBeTruthy();
    });

    it('should NOT be selectable by default', () => {
        const { debugElement } = createComponent(TestTag);

        expect(isTagSelectable(debugElement)).toBeFalsy();
    });

    it('should be selectable by default in tag-list', () => {
        const { debugElement } = createComponent(TestTagInsideTagList);

        expect(isTagSelectable(debugElement)).toBeTruthy();
    });

    it('should have tabindex="0" when selectable', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        expect(getTagElement(debugElement).getAttribute('tabindex')).toBe('-1');

        componentInstance.selectable.set(true);
        fixture.detectChanges();

        expect(getTagElement(debugElement).getAttribute('tabindex')).toBe('0');
    });

    it('should have tabindex="-1" by default', () => {
        const { debugElement } = createComponent(TestTag);

        expect(getTagElement(debugElement).getAttribute('tabindex')).toBe('-1');
    });

    it('should keep tabindex="-1" inside tag-list', () => {
        const { debugElement } = createComponent(TestTagInsideTagList);

        expect(getTagElement(debugElement).getAttribute('tabindex')).toBe('-1');
    });

    it('should respect manually set tabindex when selectable', () => {
        const fixture = createComponent(TestTag);
        const { debugElement, componentInstance } = fixture;

        expect(getTagElement(debugElement).getAttribute('tabindex')).toBe('-1');

        componentInstance.selectable.set(true);
        fixture.detectChanges();

        expect(getTagElement(debugElement).getAttribute('tabindex')).toBe('0');

        const tag = componentInstance.tag();

        tag.tabindex = 2;
        tag.changeDetectorRef.markForCheck();

        fixture.detectChanges();

        expect(getTagElement(debugElement).getAttribute('tabindex')).toBe('2');
    });

    it('should reflect its own and the tag list disabled state in its host bindings', () => {
        const fixture = createComponent(TagInDisableableList);
        const tag = getTagElement(fixture.debugElement);
        const expectDisabled = (disabled: boolean) => {
            expect(tag.getAttribute('disabled')).toBe(disabled ? 'true' : null);
            expect(tag.classList.contains('kbq-disabled')).toBe(disabled);
            expect(tag.getAttribute('tabindex')).toBe(disabled ? null : '-1');
            expect(tag.classList.contains('kbq-tag_draggable')).toBe(!disabled);
        };

        expectDisabled(false);

        fixture.componentInstance.listDisabled.set(true);
        fixture.detectChanges();

        expectDisabled(true);

        fixture.componentInstance.listDisabled.set(false);
        fixture.detectChanges();

        expectDisabled(false);

        fixture.componentInstance.tagDisabled.set(true);
        fixture.detectChanges();

        expectDisabled(true);
    });
});

describe('KbqTagRemove host', () => {
    it('should name a native button and hide only the nested icon', () => {
        const fixture = createComponent(NativeRemoveTag);
        const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
        const icon = button.querySelector('i');

        expect(button.getAttribute('type')).toBe('button');
        expect(button.hasAttribute('role')).toBe(false);
        expect(button.hasAttribute('aria-hidden')).toBe(false);
        expect(button.getAttribute('aria-label')).toBe('Удалить');
        expect(button.getAttribute('tabindex')).toBe('0');
        expect(icon?.getAttribute('aria-hidden')).toBe('true');
        expect(icon?.hasAttribute('aria-label')).toBe(false);
    });

    it('should keep the default tab stop of -1', () => {
        const fixture = createComponent(NativeRemoveTagDefaultTab);

        expect(fixture.nativeElement.querySelector('button').getAttribute('tabindex')).toBe('-1');
    });

    it('should stop Enter and Space on a native button without synthesizing a click', () => {
        const fixture = createComponent(NativeRemoveTag);
        const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
        const bubbled: string[] = [];
        let clicks = 0;

        fixture.nativeElement.addEventListener('keydown', (event: KeyboardEvent) => bubbled.push(event.key));
        button.addEventListener('click', () => clicks++);

        const enter = dispatchKeyboardEvent(button, 'keydown', ENTER, undefined, 'Enter');
        const space = dispatchKeyboardEvent(button, 'keydown', SPACE, undefined, ' ');

        expect(enter.defaultPrevented).toBe(false);
        expect(space.defaultPrevented).toBe(false);
        expect(bubbled).toEqual([]);
        expect(clicks).toBe(0);
        expect(isTagEditing(fixture.debugElement)).toBe(false);
        expect(isTagSelected(fixture.debugElement)).toBe(false);
    });

    it('should synthesize one click on a legacy host and stop the key', () => {
        const fixture = createComponent(LegacyRemoveTag);
        const remove = getTagRemoveElement(fixture.debugElement);
        const bubbled: string[] = [];
        let clicks = 0;

        fixture.nativeElement.addEventListener('keydown', (event: KeyboardEvent) => bubbled.push(event.key));
        remove.addEventListener('click', () => clicks++);

        const enter = dispatchKeyboardEvent(remove, 'keydown', ENTER, undefined, 'Enter');
        const space = dispatchKeyboardEvent(remove, 'keydown', SPACE, undefined, ' ');

        expect(enter.defaultPrevented).toBe(true);
        expect(space.defaultPrevented).toBe(true);
        expect(bubbled).toEqual([]);
        expect(clicks).toBe(2);
        expect(fixture.componentInstance.removed).toHaveBeenCalledTimes(2);
        expect(isTagEditing(fixture.debugElement)).toBe(false);
        expect(isTagSelected(fixture.debugElement)).toBe(false);
    });
});

describe('Tag content slots', () => {
    it('should project explicit prefix and suffix independently of their source order', () => {
        const fixture = createComponent(TagSlotsTest);
        const wrapper = fixture.nativeElement.querySelector('.kbq-tag__wrapper') as HTMLElement;

        expect(Array.from(wrapper.children, (element) => (element as HTMLElement).id || null)).toEqual([
            'prefix',
            null,
            'remove',
            'suffix'
        ]);
        expect(wrapper.querySelector('#prefix')?.classList).toContain('kbq-tag-prefix');
        expect(wrapper.querySelector('#suffix')?.classList).toContain('kbq-tag-suffix');
        expect(wrapper.querySelector('#remove')?.classList).not.toContain('kbq-icon_left');
        expect(wrapper.querySelector('.kbq-tag__text #label')).not.toBeNull();
    });

    it('should apply the suffix host directive to remove and edit-submit controls', () => {
        const fixture = createComponent(TagSlotsTest);
        const remove = fixture.debugElement.query(By.directive(KbqTagRemove));

        expect(remove.injector.get(KbqTagSuffix)).toBeInstanceOf(KbqTagSuffix);
        expect(remove.nativeElement.classList).toContain('kbq-tag-suffix');

        getTagElement(fixture.debugElement).dispatchEvent(new MouseEvent('dblclick'));
        fixture.detectChanges();

        const editSubmit = fixture.debugElement.query(By.directive(KbqTagEditSubmit));

        expect(editSubmit.injector.get(KbqTagSuffix)).toBeInstanceOf(KbqTagSuffix);
        expect(editSubmit.nativeElement.classList).toContain('kbq-tag-suffix');
        expect(fixture.nativeElement.querySelector('.kbq-tag__wrapper #remove')).toBeNull();
        expect(fixture.nativeElement.querySelector('.kbq-tag__wrapper #edit-submit')).not.toBeNull();
    });
});

@Component({
    imports: [KbqTagsModule],
    template: `
        <kbq-tag-list>
            @if (shouldShow) {
                <div>
                    <kbq-tag
                        [selectable]="selectable"
                        [removable]="removable"
                        [color]="color"
                        [selected]="selected"
                        [disabled]="disabled"
                        (focus)="tagFocus($event)"
                        (destroyed)="tagDestroy($event)"
                        (selectionChange)="tagSelectionChange($event)"
                        (removed)="tagRemove($event)"
                    >
                        {{ name }}
                    </kbq-tag>
                </div>
            }
        </kbq-tag-list>
    `
})
class SingleTag {
    readonly tagList = viewChild.required(KbqTagList);

    disabled: boolean = false;
    name: string = 'Test';
    color: string = 'primary';
    selected: boolean = false;
    selectable: boolean = true;
    removable: boolean = true;
    shouldShow: boolean = true;

    tagFocus: (event?: KbqTagEvent) => void = () => {};

    tagDestroy: (event?: KbqTagEvent) => void = () => {};

    tagSelectionChange: (event?: KbqTagSelectionChange) => void = () => {};

    tagRemove: (event?: KbqTagEvent) => void = () => {};
}

@Component({
    imports: [KbqTagsModule],
    template: `
        <kbq-tag-list draggable [disabled]="listDisabled()">
            <kbq-tag [disabled]="tagDisabled()">Tag</kbq-tag>
        </kbq-tag-list>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class TagInDisableableList {
    readonly listDisabled = signal(false);
    readonly tagDisabled = signal(false);
}

@Component({
    imports: [KbqTagsModule],
    template: `
        <kbq-basic-tag>{{ name }}</kbq-basic-tag>
    `
})
class BasicTag {}

@Component({
    imports: [KbqTagsModule, KbqIconModule],
    template: `
        <kbq-tag editable>
            <i id="suffix" kbqTagSuffix kbq-icon="kbq-chevron-down-s_16"></i>
            <span id="label">Tag</span>
            <i id="remove" kbqTagRemove kbq-icon="kbq-xmark-s_16"></i>
            <i id="prefix" kbqTagPrefix kbq-icon="kbq-circle-info_16"></i>
            <input kbqTagEditInput />
            <i id="edit-submit" kbqTagEditSubmit kbq-icon="kbq-check-s_16"></i>
        </kbq-tag>
    `
})
class TagSlotsTest {}

@Component({
    imports: [KbqTagsModule, KbqIconModule],
    template: `
        <kbq-tag editable selectable (removed)="removed($event)">
            Tag
            <button type="button" kbqTagRemove [tabIndex]="0">
                <i kbq-icon="kbq-xmark-s_16"></i>
            </button>
            <input kbqTagEditInput />
        </kbq-tag>
    `
})
class NativeRemoveTag {
    readonly removed = vi.fn();
}

@Component({
    imports: [KbqTagsModule, KbqIconModule],
    template: `
        <kbq-tag>
            Tag
            <button type="button" kbqTagRemove>
                <i kbq-icon="kbq-xmark-s_16"></i>
            </button>
        </kbq-tag>
    `
})
class NativeRemoveTagDefaultTab {}

@Component({
    imports: [KbqTagsModule, KbqIconModule],
    template: `
        <kbq-tag editable selectable (removed)="removed($event)">
            Tag
            <i kbqTagRemove kbq-icon="kbq-xmark-s_16"></i>
            <input kbqTagEditInput />
        </kbq-tag>
    `
})
class LegacyRemoveTag {
    readonly removed = vi.fn();
}

@Component({
    imports: [KbqTagsModule],
    template: `
        <kbq-tag selectable>Tag</kbq-tag>
        <button>Outside</button>
    `
})
class TagDrivenByEffects {
    readonly tag = viewChild.required(KbqTag);

    readonly wantSelected = signal(false);
    readonly toggles = signal(0);
    readonly wantFocus = signal(false);
    readonly runs = { select: 0, toggle: 0, focus: 0 };

    constructor() {
        effect(() => {
            if (!this.wantSelected()) return;

            this.runs.select++;
            this.tag().select();
        });

        effect(() => {
            if (!this.toggles() || this.runs.toggle >= 10) return;

            this.runs.toggle++;
            this.tag().toggleSelected();
        });

        effect(() => {
            if (!this.wantFocus() || this.runs.focus >= 10) return;

            this.runs.focus++;
            this.tag().focus();
        });
    }
}

describe('KbqTag called from an effect', () => {
    let fixture: ComponentFixture<TagDrivenByEffects>;

    beforeEach(() => {
        fixture = createComponent(TagDrivenByEffects);
        fixture.detectChanges();
    });

    it('should not make an effect that selects it run again when it is deselected', () => {
        const { componentInstance } = fixture;

        componentInstance.wantSelected.set(true);
        fixture.detectChanges();
        componentInstance.tag().deselect();
        fixture.detectChanges();

        expect(componentInstance.tag().selected()).toBe(false);
        expect(componentInstance.runs.select).toBe(1);
    });

    it('should not loop when an effect toggles it', () => {
        const { componentInstance } = fixture;

        componentInstance.toggles.set(1);
        fixture.detectChanges();

        expect(componentInstance.tag().selected()).toBe(true);
        expect(componentInstance.runs.toggle).toBe(1);
    });

    it('should not make an effect that focuses it run again when it loses focus', () => {
        const { componentInstance } = fixture;
        const outside: HTMLButtonElement = fixture.nativeElement.querySelector('button');

        componentInstance.wantFocus.set(true);
        fixture.detectChanges();
        outside.focus();
        fixture.detectChanges();

        expect(document.activeElement).toBe(outside);
        expect(componentInstance.runs.focus).toBe(1);
    });
});
