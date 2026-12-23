import { ENTER, ESCAPE, SPACE, TAB } from '@angular/cdk/keycodes';
import { SharedResizeObserver } from '@angular/cdk/observers/private';
import {
    type CdkConnectedOverlay,
    CloseScrollStrategy,
    OverlayContainer,
    RepositionScrollStrategy
} from '@angular/cdk/overlay';
import {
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
import {
    type AbstractControl,
    FormControl,
    FormGroup,
    FormsModule,
    ReactiveFormsModule,
    Validators
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import { DateTime } from 'luxon';
import { defer, delay, map, type Observable, of, Subject } from 'rxjs';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import {
    createKeyboardEvent,
    dispatchEvent,
    dispatchKeyboardEvent,
    KbqOptionModule,
    KbqOverlayLayer,
    ruRULocaleData
} from '@koobiq/components/core';
import { KbqDatepicker, KbqDatepickerInput, KbqDatepickerModule } from '@koobiq/components/datepicker';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqFormField, KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqModalService } from '@koobiq/components/modal';
import { KbqSelect, KbqSelectModule } from '@koobiq/components/select';
import { KbqTagsModule } from '@koobiq/components/tags';
import { KbqTextareaModule } from '@koobiq/components/textarea';
import { KbqTimepicker, KbqTimepickerModule } from '@koobiq/components/timepicker';
import { KbqTooltipTrigger } from '@koobiq/components/tooltip';
import {
    KBQ_INLINE_EDIT_SAVE_ERROR_HANDLER,
    KbqInlineEdit,
    type KbqInlineEditMode,
    kbqInlineEditSaveProgressDelay,
    kbqInlineEditSaveProgressMinimumDuration
} from './inline-edit';
import { KbqInlineEditModule } from './module';

/** `toHaveNoViolations()` walks the whole subtree, which takes far longer than the 2s default of the suite. */
const AXE_TIMEOUT = 15000;

// The modal's own animation timeout, which is internal to its entry point.
const MODAL_ANIMATE_DURATION = 300;

const setup = <T>(component: Type<T>, providers: Provider[] = []): ComponentFixture<T> => {
    TestBed.configureTestingModule({
        imports: [component],
        providers: [...providers]
    });
    const fixture = TestBed.createComponent<T>(component);

    fixture.autoDetectChanges();

    return fixture;
};

const componentCssClasses = {
    panel: '.kbq-inline-edit__panel',
    focusContainer: '.kbq-inline-edit',
    terminalButtons: '.kbq-inline-edit__action-buttons',
    terminalButtonItem: '.kbq-inline-edit__action-button',
    menuMask: '.kbq-inline-edit__menu-mask',
    menu: '.kbq-inline-edit__menu',
    overlay: '.cdk-overlay-pane',
    selectPanel: '.kbq-select__panel',
    viewContent: '.kbq-inline-edit__view-content',
    focusAnchor: '.kbq-inline-edit__focus-anchor'
};

const simulateKeyboardFocus = <T>(fixture: ComponentFixture<T>, debugElement: DebugElement): void => {
    dispatchKeyboardEvent(fixture.nativeElement, 'keydown', TAB);
    debugElement.nativeElement.focus();
    fixture.detectChanges();
};

const getInlineEditDebugElement = (debugElement: DebugElement): DebugElement => {
    return debugElement.query(By.directive(KbqInlineEdit));
};

const getInlineEditFocusContainerDebugElement = (debugElement: DebugElement): DebugElement => {
    return debugElement.query(By.css(componentCssClasses.focusContainer));
};

const getViewContentDebugElement = (debugElement: DebugElement): DebugElement => {
    return debugElement.query(By.css(componentCssClasses.viewContent));
};

const getMaskDebugElement = (debugElement: DebugElement): DebugElement => {
    return debugElement.query(By.css(componentCssClasses.menuMask));
};

const getOverlayElement = (): HTMLElement | null => {
    return document.querySelector(componentCssClasses.overlay);
};

const getOverlayContainerElement = (): HTMLElement => TestBed.inject(OverlayContainer).getContainerElement();

/** Resolves a button of the host by its label, so the specs do not depend on the order of the buttons. */
const getNamedButton = (debugElement: DebugElement, label: string): HTMLButtonElement => {
    const button = debugElement
        .queryAll(By.css('button'))
        .find(({ nativeElement }) => (nativeElement as HTMLElement).textContent?.trim() === label);

    if (!button) {
        throw new Error(`No button labelled "${label}" in the host.`);
    }

    return button.nativeElement;
};

/** Dispatches Tab on `element` and hands the event back, so a spec can assert on `defaultPrevented`. */
const dispatchTab = (element: HTMLElement, backwards = false): KeyboardEvent => {
    const event = createKeyboardEvent('keydown', TAB, element, 'Tab');

    if (backwards) {
        Object.defineProperties(event, { shiftKey: { get: () => true } });
    }

    dispatchEvent(element, event);

    return event;
};

describe('KbqInlineEdit', () => {
    afterEach(() => vi.useRealTimers());

    it('should setup with default parameters', () => {
        const { debugElement } = setup(TestComponent);

        expect(
            Object.keys(getInlineEditDebugElement(debugElement).classes).filter(
                (className) => !className.startsWith('ng-tns')
            )
        ).toMatchSnapshot();
    });

    it('should add css class when label provided', () => {
        const fixture = setup(TestComponent);
        const { componentInstance, debugElement } = fixture;

        componentInstance.toggleLabelVisibility();
        fixture.detectChanges();

        expect(
            Object.keys(getInlineEditDebugElement(debugElement).classes).filter(
                (className) => !className.startsWith('ng-tns')
            )
        ).toMatchSnapshot();
    });

    it('should toggle mode on click / space / enter', () => {
        const fixture = setup(TestComponent);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);
        const spyFn = vi.spyOn(componentInstance, 'onModeChange');

        const resetToInitialMode = () => {
            dispatchEvent(getOverlayElement()!, createKeyboardEvent('keydown', ESCAPE, undefined, 'Escape'));
            fixture.detectChanges();
        };

        [
            () => inlineEditDebugElement.nativeElement.click(),
            () =>
                dispatchEvent(
                    inlineEditDebugElement.nativeElement,
                    createKeyboardEvent('keydown', ENTER, undefined, 'Enter')
                ),
            () =>
                dispatchEvent(
                    inlineEditDebugElement.nativeElement,
                    createKeyboardEvent('keydown', SPACE, undefined, 'Space')
                )
        ].forEach((event, index) => {
            event();
            fixture.detectChanges();

            expect(spyFn).toHaveBeenNthCalledWith(index * 2 + 1, 'edit');

            resetToInitialMode();
        });
    });

    it('should add css class on keyboard focus', () => {
        const fixture = setup(TestComponent);
        const { debugElement } = fixture;
        const focusContainer: DebugElement = getInlineEditFocusContainerDebugElement(debugElement);

        // The tab stop is the view content, so the ring on the host has to follow subtree focus.
        simulateKeyboardFocus(fixture, getViewContentDebugElement(debugElement));

        expect(focusContainer.classes['cdk-keyboard-focused']).toBeTruthy();
    });

    it('should have terminal buttons when provided', () => {
        const fixture = setup(TestComponent);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);

        componentInstance.showActions.set(true);
        fixture.detectChanges();

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        expect(
            document.querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)
        ).toBeTruthy();
    });

    it('should emit saved event on overlay outside click', () => {
        const fixture = setup(TestComponent);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);
        const spyFn = vi.spyOn(componentInstance, 'update');

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();
        expect(spyFn).not.toHaveBeenCalled();

        document.body.click();
        fixture.detectChanges();
        expect(spyFn).toHaveBeenCalled();
    });

    describe('preset controls in edit mode', () => {
        it('should leave Enter to a tag input instead of saving', async () => {
            const fixture = setup(TestWithTagInputInEdit);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(fixture.debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const tagInput = document.querySelector<HTMLInputElement>('input.kbq-tag-input');

            expect(tagInput).toBeTruthy();

            tagInput!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
            await fixture.whenStable();

            expect(componentInstance.saved).not.toHaveBeenCalled();
            expect(inlineEditDebugElement.classes['kbq-inline-edit_edit']).toBe(true);
        });

        it('should save on Cmd+Enter or Ctrl+Enter from a tag input', async () => {
            const fixture = setup(TestWithTagInputInEdit);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(fixture.debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const tagInput = document.querySelector<HTMLInputElement>('input.kbq-tag-input');

            expect(tagInput).toBeTruthy();

            tagInput!.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Enter', metaKey: true, bubbles: true, cancelable: true })
            );
            await fixture.whenStable();

            expect(componentInstance.saved).toHaveBeenCalledTimes(1);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            document
                .querySelector<HTMLInputElement>('input.kbq-tag-input')!
                .dispatchEvent(
                    new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true })
                );
            await fixture.whenStable();

            expect(componentInstance.saved).toHaveBeenCalledTimes(2);
        });

        it('should not save when the interaction lands in a nested select panel', async () => {
            const fixture = setup(TestWithSelect);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);
            const update = vi.spyOn(componentInstance, 'update');

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const option = document.querySelector<HTMLElement>(`${componentCssClasses.selectPanel} kbq-option`)!;

            option.click();
            fixture.detectChanges();

            expect(update).not.toHaveBeenCalled();
            expect(inlineEditDebugElement.classes['kbq-inline-edit_edit']).toBe(true);
        });
    });

    it('should emit saved event on save button click', () => {
        const fixture = setup(TestComponent);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);
        const spyFn = vi.spyOn(componentInstance, 'update');

        componentInstance.showActions.set(true);
        fixture.detectChanges();

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        const saveButtonHTMLElement = document
            .querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)!
            .querySelector('button') as HTMLButtonElement | null;

        saveButtonHTMLElement?.click();

        expect(spyFn).toHaveBeenCalled();
    });

    it('should emit saved event on ENTER keydown event', async () => {
        const fixture = setup(TestComponent);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);
        const spyFn = vi.spyOn(componentInstance, 'update');

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        const overlayElement = getOverlayElement();

        dispatchEvent(overlayElement!, createKeyboardEvent('keydown', ENTER, undefined, 'Enter'));
        await fixture.whenStable();

        expect(spyFn).toHaveBeenCalled();
    });

    it('should emit canceled event on cancel terminal button click', () => {
        const fixture = setup(TestComponent);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);

        componentInstance.showActions.set(true);
        fixture.detectChanges();

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        const cancelButtonHTMLElement = document
            .querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)!
            .querySelectorAll('button')[1] as HTMLButtonElement | null;

        cancelButtonHTMLElement?.click();

        expect(componentInstance.cancel).toHaveBeenCalled();
    });

    it('should emit canceled event on ESCAPE keydown event', () => {
        const fixture = setup(TestWithTextareaControl);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        const overlayElement = getOverlayElement();

        dispatchEvent(overlayElement!, createKeyboardEvent('keydown', ESCAPE, undefined, 'Escape'));

        expect(componentInstance.cancel).toHaveBeenCalled();
    });

    it('should return previous value for control canceled event', async () => {
        const initialValue = 'TEST';
        const fixture = setup(TestComponent);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);

        componentInstance.value = initialValue;
        componentInstance.showActions.set(true);
        fixture.detectChanges();

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();
        await fixture.whenStable();

        const cancelButtonHTMLElement = document
            .querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)!
            .querySelectorAll('button')[1] as HTMLButtonElement | null;

        const control = getOverlayElement()!.querySelector('input');

        control!.value = initialValue + ' UPDATED';
        control!.dispatchEvent(new Event('input'));
        fixture.detectChanges();

        await fixture.whenStable();

        cancelButtonHTMLElement?.click();

        expect(componentInstance.cancel).toHaveBeenCalled();
        expect(componentInstance.value).toEqual(initialValue);
    });

    it('should emit saved event on CMD/CTRL + ENTER keydown event for TEXTAREA', async () => {
        let event: KeyboardEvent;
        const fixture = setup(TestWithTextareaControl);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);
        const spyFn = vi.spyOn(componentInstance, 'update');

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        const overlayElement = getOverlayElement();
        const target = overlayElement!.querySelector('.kbq-textarea');

        event = createKeyboardEvent('keydown', ENTER, target!, 'Enter');

        dispatchEvent(overlayElement!, event);

        expect(spyFn).not.toHaveBeenCalled();

        event = createKeyboardEvent('keydown', ENTER, target!, 'Enter');
        Object.defineProperties(event, {
            metaKey: { get: () => true },
            ctrlKey: { get: () => true }
        });
        dispatchEvent(overlayElement!, event);
        await fixture.whenStable();

        expect(spyFn).toHaveBeenCalled();
    });

    it('should not toggle mode on menu click', () => {
        const fixture = setup(TestWithMenu);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);
        const maskDebugElement = getMaskDebugElement(inlineEditDebugElement);
        const spyFn = vi.spyOn(componentInstance, 'onModeChange');

        maskDebugElement.query(By.css(componentCssClasses.menu)).nativeElement.click();

        expect(spyFn).not.toHaveBeenCalled();
    });

    it('should prevent close if control invalid', () => {
        const fixture = setup(TestWithValidatedControl);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);
        const spyFn = vi.spyOn(componentInstance, 'update');

        componentInstance.showActions.set(true);
        fixture.detectChanges();

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        const overlayElement = getOverlayElement();
        const target: HTMLTextAreaElement | null = overlayElement!.querySelector('.kbq-textarea');

        fixture.detectChanges();

        target?.focus();
        componentInstance.control.markAsTouched();
        componentInstance.control.updateValueAndValidity();
        fixture.detectChanges();

        const saveButtonHTMLElement = document
            .querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)!
            .querySelector('button') as HTMLButtonElement | null;

        saveButtonHTMLElement?.click();

        expect(spyFn).not.toHaveBeenCalled();
    });

    it('should save and return to view mode when commit() is called directly', () => {
        const fixture = setup(TestComponent);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);
        const spyFn = vi.spyOn(componentInstance, 'update');

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        (inlineEditDebugElement.componentInstance as KbqInlineEdit).commit();
        fixture.detectChanges();

        expect(spyFn).toHaveBeenCalled();
        expect(inlineEditDebugElement.classes['kbq-inline-edit_view']).toBe(true);
    });

    it('should not make an effect that commits it re-run when edit mode is entered again', () => {
        const fixture = setup(TestInlineEditDrivenByEffect);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        componentInstance.commit.set(true);
        fixture.detectChanges();

        expect(inlineEditDebugElement.classes['kbq-inline-edit_view']).toBe(true);

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        expect(inlineEditDebugElement.classes['kbq-inline-edit_edit']).toBe(true);
        expect(componentInstance.runs).toBe(1);
    });

    it('should not save when commit() is called while control is invalid', () => {
        const fixture = setup(TestWithValidatedControl);
        const { componentInstance, debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);
        const spyFn = vi.spyOn(componentInstance, 'update');

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        componentInstance.control.markAsTouched();
        componentInstance.control.updateValueAndValidity();
        fixture.detectChanges();

        (inlineEditDebugElement.componentInstance as KbqInlineEdit).commit();
        fixture.detectChanges();

        expect(spyFn).not.toHaveBeenCalled();
        expect(inlineEditDebugElement.classes['kbq-inline-edit_edit']).toBe(true);
    });

    it('should reposition the edit mode overlay when the surrounding layout resizes', () => {
        const resize$ = new Subject<void>();
        const fixture = setup(TestComponent, [
            { provide: SharedResizeObserver, useValue: { observe: () => resize$ } }
        ]);
        const { debugElement } = fixture;
        const inlineEdit = getInlineEditDebugElement(debugElement).componentInstance as KbqInlineEdit;

        // Enter edit mode so the overlay attaches and starts observing the layout.
        getInlineEditDebugElement(debugElement).nativeElement.click();
        fixture.detectChanges();

        const overlayRef = (inlineEdit as unknown as { overlayDir: () => CdkConnectedOverlay }).overlayDir().overlayRef;
        const updatePositionSpy = vi.spyOn(overlayRef, 'updatePosition');

        resize$.next();
        fixture.detectChanges();

        expect(updatePositionSpy).toHaveBeenCalled();
    });

    it('should keep the edit mode overlay anchored to the origin without flipping or pushing', () => {
        const fixture = setup(TestComponent);
        const { debugElement } = fixture;
        const inlineEdit = getInlineEditDebugElement(debugElement).componentInstance as KbqInlineEdit;

        getInlineEditDebugElement(debugElement).nativeElement.click();
        fixture.detectChanges();

        const overlayDir = (inlineEdit as unknown as { overlayDir: () => CdkConnectedOverlay }).overlayDir();

        expect(overlayDir.positions).toEqual([
            {
                originX: 'start',
                originY: 'top',
                overlayX: 'start',
                overlayY: 'top'
            }
        ]);
        expect(overlayDir.push).toBe(false);
    });

    describe('interactiveSelectors', () => {
        it('should not toggle mode when clicking on a built-in interactive element', () => {
            const fixture = setup(TestWithClickableContent);
            const { componentInstance, debugElement } = fixture;
            const spyFn = vi.spyOn(componentInstance, 'onModeChange');

            debugElement.query(By.css('[data-testid="link"]')).nativeElement.click();

            expect(spyFn).not.toHaveBeenCalled();
        });

        it('should toggle mode when clicking on plain text', () => {
            const fixture = setup(TestWithClickableContent);
            const { componentInstance, debugElement } = fixture;
            const spyFn = vi.spyOn(componentInstance, 'onModeChange');

            debugElement.query(By.css('[data-testid="text"]')).nativeElement.click();
            fixture.detectChanges();

            expect(spyFn).toHaveBeenCalledWith('edit');
        });

        it('should not toggle mode when clicking on element matching custom interactiveSelectors', () => {
            const fixture = setup(TestWithClickableContent);
            const { componentInstance, debugElement } = fixture;
            const spyFn = vi.spyOn(componentInstance, 'onModeChange');

            componentInstance.interactiveSelectors.set(['a', 'kbq-tag', 'button']);
            fixture.detectChanges();

            debugElement.query(By.css('[data-testid="button"]')).nativeElement.click();

            expect(spyFn).not.toHaveBeenCalled();
        });
    });

    describe('focus anchor', () => {
        it('should render focus anchor when interactive content exists', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTagContent);
            const { debugElement } = fixture;

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const anchor = debugElement.query(By.css(componentCssClasses.focusAnchor));

            expect(anchor).toBeTruthy();
            expect(anchor.nativeElement.getAttribute('tabindex')).toBe('0');
        });

        it('should set view content tabindex to -1 when interactive content exists', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTagContent);
            const { debugElement } = fixture;

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(getViewContentDebugElement(debugElement).nativeElement.getAttribute('tabindex')).toBe('-1');
        });

        it('should add anchor-focused class to host when focus anchor receives focus', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTagContent);
            const { debugElement } = fixture;

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const anchor = debugElement.query(By.css(componentCssClasses.focusAnchor));

            anchor.nativeElement.dispatchEvent(new FocusEvent('focus'));
            fixture.detectChanges();

            expect(getInlineEditDebugElement(debugElement).classes['kbq-inline-edit_anchor-focused']).toBeTruthy();
        });

        it('should remove anchor-focused class from host when focus anchor loses focus', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTagContent);
            const { debugElement } = fixture;

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const anchor = debugElement.query(By.css(componentCssClasses.focusAnchor));

            anchor.nativeElement.dispatchEvent(new FocusEvent('focus'));
            fixture.detectChanges();

            anchor.nativeElement.dispatchEvent(new FocusEvent('blur'));
            fixture.detectChanges();

            expect(getInlineEditDebugElement(debugElement).classes['kbq-inline-edit_anchor-focused']).toBeFalsy();
        });

        it('should open edit mode on Enter keydown on focus anchor', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTagContent);
            const { componentInstance, debugElement } = fixture;
            const spyFn = vi.spyOn(componentInstance, 'onModeChange');

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const anchor = debugElement.query(By.css(componentCssClasses.focusAnchor));

            dispatchEvent(anchor.nativeElement, createKeyboardEvent('keydown', ENTER, anchor.nativeElement, 'Enter'));
            fixture.detectChanges();

            expect(spyFn).toHaveBeenCalledWith('edit');
        });

        it('should not render focus anchor in edit mode', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTagContent);
            const { debugElement } = fixture;
            const inlineEditEl = getInlineEditDebugElement(debugElement).nativeElement;

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            inlineEditEl.click();
            fixture.detectChanges();

            expect(debugElement.query(By.css(componentCssClasses.focusAnchor))).toBeNull();
        });

        it('should not render focus anchor when no interactive content exists', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestComponent);
            const { debugElement } = fixture;

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(debugElement.query(By.css(componentCssClasses.focusAnchor))).toBeNull();
        });
    });

    it('should open select panel on mode toggle', async () => {
        const fixture = setup(TestWithSelect);
        const { debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();

        await fixture.whenStable();

        expect(document.querySelector(componentCssClasses.selectPanel)).toBeTruthy();
    });

    describe('select-style editor', () => {
        it('should mark a single select as such and add the select-style panel class while editing', async () => {
            const fixture = setup(TestWithSelect);
            const { debugElement } = fixture;
            const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);

            expect(inlineEditDebugElement.classes['kbq-inline-edit_select']).toBe(true);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(document.querySelector(`${componentCssClasses.panel}.kbq-inline-edit__panel_select`)).toBeTruthy();
        });

        it('should connect the select panel to the inline-edit host', async () => {
            const fixture = setup(TestWithSelect);
            const { debugElement } = fixture;
            const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const formField = fixture.debugElement.query(By.directive(KbqFormField)).componentInstance as KbqFormField;

            expect(formField.getConnectedOverlayOrigin().nativeElement).toBe(inlineEditDebugElement.nativeElement);
        });

        it('should not treat a multi-select as a select-style editor', async () => {
            const fixture = setup(TestWithMultiSelect);
            const { debugElement } = fixture;
            const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);

            expect(inlineEditDebugElement.classes['kbq-inline-edit_select']).toBeFalsy();

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(document.querySelector(`${componentCssClasses.panel}.kbq-inline-edit__panel_select`)).toBeNull();
        });

        it('should not override the overlay origin for a non-select control', async () => {
            const fixture = setup(TestComponent);
            const { debugElement } = fixture;
            const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const formField = fixture.debugElement.query(By.directive(KbqFormField)).componentInstance as KbqFormField;

            expect(formField.getConnectedOverlayOrigin().nativeElement).not.toBe(inlineEditDebugElement.nativeElement);
        });

        it('should restore the selection of a select without a form control on cancel', async () => {
            const fixture = setup(TestWithSelectWithoutForms);
            const inlineEditDebugElement = getInlineEditDebugElement(fixture.debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const select: KbqSelect = fixture.debugElement.query(By.directive(KbqSelect)).componentInstance;

            select.options.get(2)!.selectViaInteraction();
            fixture.detectChanges();

            expect(select.value()).toBe('Option #2');

            const cancelButton = document
                .querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)!
                .querySelectorAll('button')[1] as HTMLButtonElement;

            cancelButton.click();
            await fixture.whenStable();

            expect(select.value()).toBe('Option #0');
            expect(select.triggerValue).toBe('Option #0');
        });
    });

    it('should stay in view mode when commit() is followed by a redundant outside-click save()', async () => {
        // A control whose panel is a separate CDK overlay (e.g. kbq-select) makes the overlay's own
        // outside-click detection see clicks on that panel as "outside" inline-edit's overlay, so both
        // the control's own (selectionChange)-driven commit() and the overlay's outside-click handler
        // can fire for the same interaction. Since save() used to be an unconditional toggle, the
        // second (redundant) call would flip the mode straight back to 'edit'.
        const fixture = setup(TestWithSelectAutoCommit);
        const { debugElement } = fixture;
        const inlineEditDebugElement: DebugElement = getInlineEditDebugElement(debugElement);
        const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;

        inlineEditDebugElement.nativeElement.click();
        fixture.detectChanges();
        await fixture.whenStable();

        inlineEdit.commit();
        (inlineEdit as any).save();
        fixture.detectChanges();

        expect(inlineEditDebugElement.classes['kbq-inline-edit_view']).toBe(true);
    });

    describe('with multiple form fields', () => {
        it('should emit saved event when both form fields are valid', async () => {
            const fixture = setup(TestWithMultipleFormFields);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            componentInstance.showActions.set(true);
            fixture.detectChanges();

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const saveButton = document
                .querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)!
                .querySelector('button') as HTMLButtonElement;

            saveButton.click();

            expect(componentInstance.update).toHaveBeenCalled();
        });

        it('should prevent save when first form field is invalid', async () => {
            const fixture = setup(TestWithMultipleFormFields);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            componentInstance.showActions.set(true);
            fixture.detectChanges();

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            componentInstance.form.controls.firstName.setValue('');
            componentInstance.form.controls.firstName.markAsTouched();
            componentInstance.form.controls.firstName.updateValueAndValidity();
            fixture.detectChanges();

            const saveButton = document
                .querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)!
                .querySelector('button') as HTMLButtonElement;

            saveButton.click();

            expect(componentInstance.update).not.toHaveBeenCalled();
        });

        it('should prevent save when second form field is invalid', async () => {
            const fixture = setup(TestWithMultipleFormFields);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            componentInstance.showActions.set(true);
            fixture.detectChanges();

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            componentInstance.form.controls.lastName.setValue('');
            componentInstance.form.controls.lastName.markAsTouched();
            componentInstance.form.controls.lastName.updateValueAndValidity();
            fixture.detectChanges();

            const saveButton = document
                .querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)!
                .querySelector('button') as HTMLButtonElement;

            saveButton.click();

            expect(componentInstance.update).not.toHaveBeenCalled();
        });

        it('should restore initial values for both form fields on cancel', async () => {
            const fixture = setup(TestWithMultipleFormFields);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            componentInstance.showActions.set(true);
            fixture.detectChanges();

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const inputs = getOverlayElement()!.querySelectorAll<HTMLInputElement>('input');

            inputs[0].value = 'Jane';
            inputs[0].dispatchEvent(new Event('input'));
            inputs[1].value = 'Smith';
            inputs[1].dispatchEvent(new Event('input'));
            fixture.detectChanges();

            const cancelButton = document
                .querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)!
                .querySelectorAll('button')[1] as HTMLButtonElement;

            cancelButton.click();

            expect(componentInstance.form.value).toEqual({ firstName: 'John', lastName: 'Doe' });
        });

        it('should ignore values past the last form field on cancel', async () => {
            const fixture = setup(TestWithMoreValuesThanFormFields);
            const { componentInstance, debugElement } = fixture;

            getInlineEditDebugElement(debugElement).nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            dispatchEvent(getOverlayElement()!, createKeyboardEvent('keydown', ESCAPE, undefined, 'Escape'));
            fixture.detectChanges();

            expect(componentInstance.control.value).toBe('First');
            expect(componentInstance.cancel).toHaveBeenCalled();
        });

        it('should save on Tab from the last control of the panel when form is valid', async () => {
            const fixture = setup(TestWithMultipleFormFields);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const inputs = getOverlayElement()!.querySelectorAll<HTMLInputElement>('input');
            const lastInput = inputs[inputs.length - 1];

            dispatchTab(lastInput);
            await fixture.whenStable();

            expect(componentInstance.update).toHaveBeenCalled();
        });

        it('should not save on Tab from a control in the middle of the panel', async () => {
            const fixture = setup(TestWithMultipleFormFields);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const firstInput = getOverlayElement()!.querySelectorAll<HTMLInputElement>('input')[0];

            dispatchTab(firstInput);
            await fixture.whenStable();

            expect(componentInstance.update).not.toHaveBeenCalled();
        });

        it('should save on Shift+Tab from the first control of the panel when form is valid', async () => {
            const fixture = setup(TestWithMultipleFormFields);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const firstInput = getOverlayElement()!.querySelectorAll<HTMLInputElement>('input')[0];

            dispatchTab(firstInput, true);
            await fixture.whenStable();

            expect(componentInstance.update).toHaveBeenCalled();
        });

        it('should pass overlayPanelClass to panel', () => {
            const fixture = setup(TestComponent);
            const { debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();

            const overlay = getOverlayElement();

            expect(overlay?.classList.contains('test-custom-inline-edit-panel')).toBeTruthy();
        });
    });

    describe('validationTooltip', () => {
        const openEditAndInvalidate = (fixture: ComponentFixture<TestWithDynamicValidationTooltip>) => {
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();

            getOverlayElement()!.querySelector<HTMLElement>('.kbq-textarea')?.focus();
            componentInstance.control.markAsTouched();
            componentInstance.control.updateValueAndValidity();
            fixture.detectChanges();

            return inlineEditDebugElement;
        };

        const clickSave = () => {
            const terminalButtonList = document.querySelectorAll(
                `${componentCssClasses.panel} ${componentCssClasses.terminalButtonItem}`
            );

            const saveButton = terminalButtonList.length && terminalButtonList[0].firstElementChild;

            expect(saveButton).toBeTruthy();
            expect(saveButton instanceof HTMLButtonElement).toBeTruthy();

            (saveButton as HTMLButtonElement).click();
        };

        const offscreenRect: DOMRect = {
            top: -500,
            left: 0,
            bottom: -400,
            right: 100,
            width: 100,
            height: 100,
            x: 0,
            y: -500,
            toJSON: () => ({})
        };

        const setupOffscreen = (fixture: ComponentFixture<TestWithDynamicValidationTooltip>) => {
            const { componentInstance } = fixture;

            componentInstance.validationTooltip.set('Required field');

            const inlineEditDebugElement = openEditAndInvalidate(fixture);
            const inlineEdit = inlineEditDebugElement.componentInstance as any;
            const overlayOrigin: HTMLElement = inlineEdit.overlayOrigin();

            vi.spyOn(overlayOrigin, 'getBoundingClientRect').mockReturnValue(offscreenRect);

            const scrollIntoViewSpy = vi.spyOn(overlayOrigin, 'scrollIntoView');
            const tooltipTrigger = inlineEdit.tooltipTrigger();
            const updatePositionSpy = vi.spyOn(tooltipTrigger, 'updatePosition');
            const showSpy = vi.spyOn(tooltipTrigger, 'show');

            return { scrollIntoViewSpy, updatePositionSpy, showSpy };
        };

        it('should not show tooltip when empty string is passed and control is invalid', () => {
            const fixture = setup(TestWithDynamicValidationTooltip);
            const { componentInstance } = fixture;

            componentInstance.validationTooltip.set('');

            const inlineEditDebugElement = openEditAndInvalidate(fixture);
            const tooltipTrigger = (inlineEditDebugElement.componentInstance as any).tooltipTrigger();
            const showSpy = vi.spyOn(tooltipTrigger, 'show');

            clickSave();

            expect(showSpy).not.toHaveBeenCalled();
        });

        it('should hide the tooltip once the control becomes valid again', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithDynamicValidationTooltip);
            const { componentInstance } = fixture;

            componentInstance.validationTooltip.set('Required field');

            const inlineEditDebugElement = openEditAndInvalidate(fixture);
            const tooltipTrigger = (inlineEditDebugElement.componentInstance as any).tooltipTrigger();

            clickSave();

            // `show()` reveals the tooltip after `kbqEnterDelay` (400ms by default) plus a small buffer for the deferred show.
            await vi.advanceTimersByTimeAsync(tooltipTrigger.enterDelay + 10);
            expect(tooltipTrigger.isOpen).toBe(true);

            const hideSpy = vi.spyOn(tooltipTrigger, 'hide');

            componentInstance.control.setValue('Some text');
            componentInstance.control.updateValueAndValidity();
            fixture.detectChanges();

            await vi.advanceTimersByTimeAsync(0);
            expect(hideSpy).toHaveBeenCalled();
            expect(tooltipTrigger.isOpen).toBe(false);
        });

        it('should stop watching the controls once the editor closes', async () => {
            const fixture = setup(TestWithDynamicValidationTooltip);
            const { componentInstance, debugElement } = fixture;
            const inlineEdit: KbqInlineEdit = getInlineEditDebugElement(debugElement).componentInstance;
            // Projected into the overlay only while editing, so out of the reach of `debugElement.query`.
            const formField: KbqFormField = inlineEdit['formFieldRef']()!;
            const controlReads = vi.spyOn(formField, 'control');

            const editAndClose = async () => {
                inlineEdit.toggleMode();
                await fixture.whenStable();
                inlineEdit.toggleMode();
                await fixture.whenStable();
            };

            // Both measured changes go from one non-empty value to another, so the form field reacts the same.
            const readsOnChange = async (value: string): Promise<number> => {
                controlReads.mockClear();
                componentInstance.control.setValue(value);
                fixture.detectChanges();
                await fixture.whenStable();

                return controlReads.mock.calls.length;
            };

            componentInstance.control.setValue('initial');
            await editAndClose();

            const readsAfterOneSession = await readsOnChange('first');

            await editAndClose();
            await editAndClose();

            expect(await readsOnChange('second')).toBe(readsAfterOneSession);
        });

        it('should show the tooltip immediately when the control is already fully visible', () => {
            const onscreenRect: DOMRect = {
                top: 10,
                left: 10,
                bottom: 50,
                right: 110,
                width: 100,
                height: 40,
                x: 10,
                y: 10,
                toJSON: () => ({})
            };

            const fixture = setup(TestWithDynamicValidationTooltip);
            const { componentInstance } = fixture;

            componentInstance.validationTooltip.set('Required field');

            const inlineEditDebugElement = openEditAndInvalidate(fixture);
            const inlineEdit = inlineEditDebugElement.componentInstance as any;

            vi.spyOn(inlineEdit.overlayOrigin(), 'getBoundingClientRect').mockReturnValue(onscreenRect);

            const scrollIntoViewSpy = vi.spyOn(inlineEdit.overlayOrigin(), 'scrollIntoView');
            const showSpy = vi.spyOn(inlineEdit.tooltipTrigger(), 'show');

            clickSave();

            expect(scrollIntoViewSpy).not.toHaveBeenCalled();
            expect(showSpy).toHaveBeenCalled();
        });

        describe('when the control is scrolled out of view', () => {
            it('should scroll the control into view immediately and show tooltip once scrollend fires', async () => {
                vi.useFakeTimers();

                const fixture = setup(TestWithDynamicValidationTooltip);
                const { scrollIntoViewSpy, updatePositionSpy, showSpy } = setupOffscreen(fixture);

                clickSave();

                expect(scrollIntoViewSpy).toHaveBeenCalledWith({
                    block: 'center',
                    inline: 'nearest',
                    behavior: 'smooth'
                });
                expect(showSpy).not.toHaveBeenCalled();

                window.dispatchEvent(new Event('scrollend'));

                expect(updatePositionSpy).toHaveBeenCalled();
                expect(showSpy).toHaveBeenCalled();

                // Flush the tooltip's own `kbqEnterDelay` timer (default 400ms) scheduled by `show()` —
                // the scrollend above already settled the scroll-into-view request, so nothing else is pending.
                await vi.advanceTimersByTimeAsync(800);
            });

            it('should show the tooltip after a timeout if scrollend never fires', async () => {
                vi.useFakeTimers();

                const fixture = setup(TestWithDynamicValidationTooltip);
                const { showSpy } = setupOffscreen(fixture);

                clickSave();
                expect(showSpy).not.toHaveBeenCalled();

                await vi.advanceTimersByTimeAsync(800);
                expect(showSpy).toHaveBeenCalledTimes(1);

                // A late scrollend must not show the tooltip a second time.
                window.dispatchEvent(new Event('scrollend'));
                expect(showSpy).toHaveBeenCalledTimes(1);
            });
        });

        it('should use a reposition scroll strategy instead of the tooltip default close strategy', () => {
            // The validation tooltip is anchored inside the edit-mode overlay (an overlay inside another
            // overlay) and is shown right after programmatically scrolling its origin into view — closing it
            // on that very scroll (the tooltip's default behavior) would immediately undo `show()`.
            const fixture = setup(TestWithDynamicValidationTooltip);
            const inlineEditDebugElement = openEditAndInvalidate(fixture);
            const tooltipTrigger = (inlineEditDebugElement.componentInstance as any).tooltipTrigger();

            expect(tooltipTrigger.scrollStrategy()).toBeInstanceOf(RepositionScrollStrategy);
        });

        it('should not leak the reposition scroll strategy into a tooltip projected into edit mode', () => {
            // The reposition override is passed to the validation tooltip's own `[kbqTooltipScrollStrategy]`
            // input, not provided via DI on the component — so it must not affect other `kbqTooltip`s declared
            // on content projected into `[kbqInlineEditEditMode]`, which should keep the library default.
            const fixture = setup(TestWithDynamicValidationTooltip);
            const { debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();

            const projectedTooltipTrigger = fixture.debugElement
                .query(By.css('[data-testid="projected-tooltip"]'))
                .injector.get(KbqTooltipTrigger) as any;

            expect(projectedTooltipTrigger.scrollStrategy()).toBeInstanceOf(CloseScrollStrategy);
            expect(projectedTooltipTrigger.scrollStrategy()).not.toBeInstanceOf(RepositionScrollStrategy);
        });

        it('should show the tooltip with showTooltipOnError left at its default', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithDynamicValidationTooltip);
            const { componentInstance } = fixture;

            componentInstance.validationTooltip.set('Required field');

            const inlineEditDebugElement = openEditAndInvalidate(fixture);
            const tooltipTrigger = (inlineEditDebugElement.componentInstance as any).tooltipTrigger();

            clickSave();

            await vi.advanceTimersByTimeAsync(tooltipTrigger.enterDelay + 10);

            expect(tooltipTrigger.isOpen).toBe(true);
        });

        it('should keep the scrollend listener until the overlay detaches', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithDynamicValidationTooltip);

            setupOffscreen(fixture);
            clickSave();

            // The fallback fires without a scrollend, and the listener has to survive it: only `cancel()`
            // removes it, and `cancel()` is reachable only through the handle the fallback used to drop.
            await vi.advanceTimersByTimeAsync(800);

            const removeListenerSpy = vi.spyOn(window, 'removeEventListener');

            dispatchEvent(getOverlayElement()!, createKeyboardEvent('keydown', ESCAPE, undefined, 'Escape'));
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(removeListenerSpy).toHaveBeenCalledWith('scrollend', expect.any(Function), { capture: true });
        });

        it('should register exactly one scrollend listener across two rejected saves', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithDynamicValidationTooltip);
            const addListenerSpy = vi.spyOn(window, 'addEventListener');

            setupOffscreen(fixture);

            clickSave();
            await vi.advanceTimersByTimeAsync(800);
            clickSave();
            await vi.advanceTimersByTimeAsync(800);

            const scrollEndListeners = addListenerSpy.mock.calls.filter(([type]) => type === 'scrollend');

            expect(scrollEndListeners).toHaveLength(1);
        });
    });

    describe('accessibility', () => {
        it(
            'has no axe violations in edit mode',
            async () => {
                const fixture = setup(TestComponent);

                getInlineEditDebugElement(fixture.debugElement).nativeElement.click();
                fixture.detectChanges();
                await fixture.whenStable();

                await expect(getOverlayContainerElement()).toHaveNoViolations();
            },
            AXE_TIMEOUT
        );

        it(
            'has no axe violations in view mode',
            async () => {
                const fixture = setup(TestComponent);

                await fixture.whenStable();

                await expect(fixture.nativeElement).toHaveNoViolations();
            },
            AXE_TIMEOUT
        );

        it('should not add tab stops of its own to the edit overlay', async () => {
            const fixture = setup(TestComponent);

            getInlineEditDebugElement(fixture.debugElement).nativeElement.click();
            fixture.detectChanges();
            await fixture.whenStable();

            const tabStops = getOverlayElement()!.querySelectorAll('[tabindex="0"]');

            expect(tabStops).toHaveLength(0);
        });

        it('should announce the view content as a collapsed button', () => {
            const fixture = setup(TestComponent);
            const viewContent = getViewContentDebugElement(fixture.debugElement).nativeElement;

            expect(viewContent.getAttribute('role')).toBe('button');
            expect(viewContent.getAttribute('tabindex')).toBe('0');
            expect(viewContent.getAttribute('aria-label')).toBe(ruRULocaleData.a11y.edit);
            expect(viewContent.getAttribute('aria-expanded')).toBe('false');
        });

        it('should flip aria-expanded when the editor opens', () => {
            const fixture = setup(TestComponent);
            const { debugElement } = fixture;
            const viewContent = getViewContentDebugElement(debugElement).nativeElement;

            getInlineEditDebugElement(debugElement).nativeElement.click();
            fixture.detectChanges();

            expect(viewContent.getAttribute('aria-expanded')).toBe('true');
        });

        it('should take the accessible name from the aria-label input', () => {
            const fixture = setup(TestWithAriaLabel);

            expect(getViewContentDebugElement(fixture.debugElement).nativeElement.getAttribute('aria-label')).toBe(
                'Assignee'
            );
        });

        it('should not leave aria-label on the host, which carries no role', () => {
            const fixture = setup(TestWithAriaLabel);

            expect(getInlineEditDebugElement(fixture.debugElement).nativeElement.hasAttribute('aria-label')).toBe(
                false
            );
        });

        it('should mark a disabled view content as such', () => {
            const fixture = setup(TestDisabled);
            const viewContent = getViewContentDebugElement(fixture.debugElement).nativeElement;

            expect(viewContent.getAttribute('aria-disabled')).toBe('true');
            expect(viewContent.getAttribute('tabindex')).toBe('-1');
        });

        it('should move the widget semantics to the focus anchor when the view content is interactive', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTagContent);
            const { debugElement } = fixture;

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            const anchor = debugElement.query(By.css(componentCssClasses.focusAnchor)).nativeElement;

            // A `button` wrapping the projected tags would be a `nested-interactive` violation.
            expect(getViewContentDebugElement(debugElement).nativeElement.hasAttribute('role')).toBe(false);
            expect(anchor.getAttribute('role')).toBe('button');
            expect(anchor.getAttribute('aria-label')).toBe(ruRULocaleData.a11y.edit);
        });
    });

    describe('focus management', () => {
        it('should return focus to the view content after cancel', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestComponent);
            const { debugElement } = fixture;

            getInlineEditDebugElement(debugElement).nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            dispatchEvent(getOverlayElement()!, createKeyboardEvent('keydown', ESCAPE, undefined, 'Escape'));
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(document.activeElement).toBe(getViewContentDebugElement(debugElement).nativeElement);
        });

        it('should return focus to the view content after a successful save', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestComponent);
            const { debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            (inlineEditDebugElement.componentInstance as KbqInlineEdit).commit();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(document.activeElement).toBe(getViewContentDebugElement(debugElement).nativeElement);
        });

        it('should return focus to the recreated focus anchor of an interactive view', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTagContent);
            const { debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            (inlineEditDebugElement.componentInstance as KbqInlineEdit).commit();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            // The anchor that was focused on the way in is gone; the restore has to resolve the new one.
            expect(document.activeElement).toBe(
                debugElement.query(By.css(componentCssClasses.focusAnchor)).nativeElement
            );
        });
    });

    describe('tab out', () => {
        const openEditor = async (fixture: ComponentFixture<unknown>): Promise<HTMLInputElement> => {
            getInlineEditDebugElement(fixture.debugElement).nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            return getOverlayElement()!.querySelector<HTMLInputElement>('input')!;
        };

        it('should move focus to the tab stop that follows the field', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSurroundingControls);
            const input = await openEditor(fixture);

            // Left to the browser, a Tab from the detached panel would restart the sequence at the top.
            const tabEvent = dispatchTab(input);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(tabEvent.defaultPrevented).toBe(true);
            expect(document.activeElement).toBe(getNamedButton(fixture.debugElement, 'middle'));
        });

        it('should move focus to the tab stop before the field on Shift+Tab', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSurroundingControls);
            const input = await openEditor(fixture);

            dispatchTab(input, true);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(document.activeElement).toBe(getNamedButton(fixture.debugElement, 'before'));
        });

        it('should skip a tab stop that refuses the focus', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSurroundingControls);
            const { debugElement } = fixture;
            const middle = getNamedButton(debugElement, 'middle');

            // A hidden control passes `isTabbable` and then takes no focus; jsdom focuses one happily, hence the stub.
            vi.spyOn(middle, 'focus').mockImplementation(() => {});

            const input = await openEditor(fixture);

            dispatchTab(input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(document.activeElement).toBe(getNamedButton(debugElement, 'after'));
        });

        it('should leave the editor open when a control in the panel answers Tab itself', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSurroundingControls);
            const { debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);
            const input = await openEditor(fixture);

            // Stands in for a select stepping through its own footer: moves the focus and prevents the default.
            input.addEventListener('keydown', (event) => {
                event.preventDefault();
                getNamedButton(debugElement, 'after').focus();
            });

            dispatchTab(input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(inlineEditDebugElement.classes['kbq-inline-edit_edit']).toBe(true);
            expect(document.activeElement).toBe(getNamedButton(debugElement, 'after'));
        });

        it('should leave the field when the control kept the focus it prevented the default for', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSurroundingControls);
            const { debugElement } = fixture;
            const input = await openEditor(fixture);

            expect(document.activeElement).toBe(input);

            // A select closing its panel keeps the focus, so the key was not spent and still leaves the field.
            input.addEventListener('keydown', (event) => event.preventDefault());

            dispatchTab(input);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(getInlineEditDebugElement(debugElement).classes['kbq-inline-edit_view']).toBe(true);
            expect(document.activeElement).toBe(getNamedButton(debugElement, 'middle'));
        });

        it('should not carry the origin of one editing session into the next', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSurroundingControls);
            const { debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);
            const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;

            // Opened by pointer, left with the key: the chain skips the path that would consume the origin.
            dispatchTab(await openEditor(fixture));
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            inlineEdit.mode.set('edit');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            inlineEdit.commit();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(inlineEditDebugElement.nativeElement.classList).toContain('cdk-program-focused');
            expect(inlineEditDebugElement.nativeElement.classList).not.toContain('cdk-mouse-focused');
        });

        it('should bring focus back into the editor a rejected value keeps open', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithValidatedControl);
            const { debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            const control = getOverlayElement()!.querySelector<HTMLTextAreaElement>('textarea')!;

            // Reproduces the select path, which runs after the browser has already moved focus out of the panel.
            control.blur();

            expect(document.activeElement).not.toBe(control);

            dispatchTab(control);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(inlineEditDebugElement.classes['kbq-inline-edit_edit']).toBe(true);
            expect(document.activeElement).toBe(control);
        });

        it('should keep focus on the control while the value is invalid', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithValidatedControl);
            const { debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            const control = getOverlayElement()!.querySelector<HTMLTextAreaElement>('textarea')!;
            const tabEvent = dispatchTab(control);

            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            // Nothing was saved, so the editor stays open and the focus stays in it.
            expect(tabEvent.defaultPrevented).toBe(true);
            expect(inlineEditDebugElement.classes['kbq-inline-edit_edit']).toBe(true);
            expect(document.activeElement).toBe(control);
        });

        it('should open the next inline edit even when it has interactive content', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTwoFields);
            const { debugElement } = fixture;
            const [first, second] = debugElement.queryAll(By.directive(KbqInlineEdit));

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            first.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            dispatchTab(getOverlayElement()!.querySelector<HTMLInputElement>('input')!);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(second.classes['kbq-inline-edit_edit']).toBe(true);
        });

        it('should restore a keyboard focus ring once the chained editor closes', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTwoFields);
            const { debugElement } = fixture;
            const [first, second] = debugElement.queryAll(By.directive(KbqInlineEdit));

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            first.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            dispatchTab(getOverlayElement()!.querySelector<HTMLInputElement>('input')!);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            dispatchEvent(getOverlayElement()!, createKeyboardEvent('keydown', ESCAPE, undefined, 'Escape'));
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            // Tab is what opened it, so the ring the host draws for `cdk-keyboard-focused` has to come back.
            expect(second.nativeElement.classList).toContain('cdk-keyboard-focused');
        });

        it('should leave the field it was tabbed out of in view mode', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithTwoFields);
            const { debugElement } = fixture;
            const [first] = debugElement.queryAll(By.directive(KbqInlineEdit));

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            first.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            dispatchTab(getOverlayElement()!.querySelector<HTMLInputElement>('input')!);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(first.classes['kbq-inline-edit_view']).toBe(true);
        });

        it('should take focus back when nothing follows the field', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestComponent);
            const { debugElement } = fixture;

            getInlineEditDebugElement(debugElement).nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            dispatchTab(getOverlayElement()!.querySelector<HTMLInputElement>('input')!);
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            // Left on `<body>`, the next Tab would start the sequence over from the top of the document.
            expect(document.activeElement).toBe(getViewContentDebugElement(debugElement).nativeElement);
        });
    });

    describe('validation gating', () => {
        it('should keep edit mode when commit() runs on a never-touched invalid control', () => {
            const fixture = setup(TestWithValidatedControl);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);
            const spyFn = vi.spyOn(componentInstance, 'update');

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();

            expect(componentInstance.control.touched).toBe(false);

            (inlineEditDebugElement.componentInstance as KbqInlineEdit).commit();
            fixture.detectChanges();

            expect(spyFn).not.toHaveBeenCalled();
            expect(inlineEditDebugElement.classes['kbq-inline-edit_edit']).toBe(true);
        });

        it('should keep edit mode when the save button runs on a never-touched invalid control', () => {
            const fixture = setup(TestWithValidatedControl);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);
            const spyFn = vi.spyOn(componentInstance, 'update');

            componentInstance.showActions.set(true);
            fixture.detectChanges();

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();

            const saveButton = document
                .querySelector(`${componentCssClasses.panel} ${componentCssClasses.terminalButtons}`)!
                .querySelector('button') as HTMLButtonElement;

            saveButton.click();
            fixture.detectChanges();

            expect(spyFn).not.toHaveBeenCalled();
            expect(inlineEditDebugElement.classes['kbq-inline-edit_edit']).toBe(true);
        });

        it('should not enter the error state while the value is still being typed', () => {
            const fixture = setup(TestWithValidatedControl);
            const { componentInstance, debugElement } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();

            const overlayElement = getOverlayElement()!;
            const textarea = overlayElement.querySelector<HTMLTextAreaElement>('.kbq-textarea')!;

            dispatchEvent(overlayElement, createKeyboardEvent('keydown', 65, textarea, 'a'));
            fixture.detectChanges();

            expect(componentInstance.control.touched).toBe(false);
            expect(overlayElement.querySelector('.kbq-form-field_invalid')).toBeNull();
        });
    });

    describe('interactive content detection', () => {
        it('should ignore interactive content that lives in the label', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithLabelAction);
            const { debugElement } = fixture;

            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(debugElement.query(By.css(componentCssClasses.focusAnchor))).toBeNull();
            expect(getViewContentDebugElement(debugElement).nativeElement.getAttribute('tabindex')).toBe('0');
        });

        it('should pick up interactive content that arrives after the first pass', async () => {
            const fixture = setup(TestWithLateContent);
            const { componentInstance, debugElement } = fixture;

            await fixture.whenStable();
            expect(debugElement.query(By.css(componentCssClasses.focusAnchor))).toBeNull();

            componentInstance.loaded.set(true);
            fixture.detectChanges();

            // One tick delivers the mutation record, the next flushes the detection debounce behind it.
            await new Promise((resolve) => setTimeout(resolve));
            await new Promise((resolve) => setTimeout(resolve));
            fixture.detectChanges();

            expect(debugElement.query(By.css(componentCssClasses.focusAnchor))).not.toBeNull();
        });

        it('should not treat an interactive ancestor outside the component as interactive content', () => {
            const fixture = setup(TestWithInteractiveAncestor);
            const { componentInstance, debugElement } = fixture;
            const spyFn = vi.spyOn(componentInstance, 'onModeChange');

            debugElement.query(By.css('[data-testid="text"]')).nativeElement.click();
            fixture.detectChanges();

            expect(spyFn).toHaveBeenCalledWith('edit');
        });
    });

    describe('saveHandler', () => {
        const openEditMode = async (fixture: ComponentFixture<TestWithSaveHandler>) => {
            const inlineEditDebugElement = getInlineEditDebugElement(fixture.debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            return inlineEditDebugElement;
        };

        const clickSave = (fixture: ComponentFixture<TestWithSaveHandler>) => {
            document
                .querySelector<HTMLButtonElement>(
                    `${componentCssClasses.panel} ${componentCssClasses.terminalButtons} button`
                )!
                .click();
            fixture.detectChanges();
        };

        const typeInControl = (fixture: ComponentFixture<TestWithSaveHandler>, value: string) => {
            const input = getOverlayElement()!.querySelector('input')!;

            input.value = value;
            input.dispatchEvent(new Event('input'));
            fixture.detectChanges();
        };

        const getLiveRegionText = (inlineEditDebugElement: DebugElement) =>
            inlineEditDebugElement.nativeElement.querySelector('[role="status"]').textContent.trim();

        // Scoped to the view content: the row also carries a visually hidden live region for the save states.
        const getViewText = (inlineEditDebugElement: DebugElement) =>
            inlineEditDebugElement.nativeElement.querySelector('.kbq-inline-edit__view-content').textContent.trim();

        it('should return to view mode with the entered value while the request is in flight', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);

            typeInControl(fixture, 'Changed');
            clickSave(fixture);

            expect(componentInstance.saveHandler).toHaveBeenCalledTimes(1);
            expect(inlineEditDebugElement.classes['kbq-inline-edit_view']).toBe(true);
            expect(getViewText(inlineEditDebugElement)).toBe('Changed');
            // The server hasn't confirmed anything yet.
            expect(componentInstance.update).not.toHaveBeenCalled();

            componentInstance.request$.next();
            fixture.detectChanges();

            expect(componentInstance.update).toHaveBeenCalledTimes(1);
            expect(inlineEditDebugElement.classes['kbq-inline-edit_save-error']).toBeFalsy();
        });

        it('should not show the progress state when the request settles before the delay', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);

            clickSave(fixture);
            await vi.advanceTimersByTimeAsync(kbqInlineEditSaveProgressDelay - 1);
            fixture.detectChanges();

            expect(inlineEditDebugElement.classes['kbq-progress']).toBeFalsy();

            componentInstance.request$.next();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(kbqInlineEditSaveProgressMinimumDuration);
            fixture.detectChanges();

            expect(inlineEditDebugElement.classes['kbq-progress']).toBeFalsy();
            expect(componentInstance.update).toHaveBeenCalledTimes(1);
        });

        it('should show the progress state after the delay and keep it for the minimum time', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);
            // Spent inside the progress window before the server answers, so the remaining hold is what is left
            // of the minimum display time rather than the whole of it.
            const elapsedBeforeResponse = 10;

            clickSave(fixture);
            await vi.advanceTimersByTimeAsync(kbqInlineEditSaveProgressDelay - 1);
            fixture.detectChanges();
            expect(inlineEditDebugElement.classes['kbq-progress']).toBeFalsy();

            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();
            expect(inlineEditDebugElement.classes['kbq-progress']).toBe(true);
            expect(getLiveRegionText(inlineEditDebugElement)).toBe('Сохранение');

            await vi.advanceTimersByTimeAsync(elapsedBeforeResponse);
            componentInstance.request$.next();
            fixture.detectChanges();
            expect(inlineEditDebugElement.classes['kbq-progress']).toBe(true);
            expect(componentInstance.update).not.toHaveBeenCalled();

            await vi.advanceTimersByTimeAsync(kbqInlineEditSaveProgressMinimumDuration - elapsedBeforeResponse - 1);
            fixture.detectChanges();
            expect(inlineEditDebugElement.classes['kbq-progress']).toBe(true);

            await vi.advanceTimersByTimeAsync(1);
            fixture.detectChanges();
            expect(inlineEditDebugElement.classes['kbq-progress']).toBeFalsy();
            expect(componentInstance.update).toHaveBeenCalledTimes(1);
        });

        it('should report a failed save and keep the unsaved value marked', async () => {
            vi.useFakeTimers();

            const saveErrorHandler = vi.fn();
            const fixture = setup(TestWithSaveHandler, [
                { provide: KBQ_INLINE_EDIT_SAVE_ERROR_HANDLER, useValue: saveErrorHandler }
            ]);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);
            const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;
            const error = new Error('Server error');

            typeInControl(fixture, 'Changed');
            clickSave(fixture);

            componentInstance.request$.error(error);
            fixture.detectChanges();

            expect(inlineEditDebugElement.classes['kbq-inline-edit_save-error']).toBe(true);
            expect(getLiveRegionText(inlineEditDebugElement)).toBe('Не удалось сохранить');
            expect(getViewText(inlineEditDebugElement)).toBe('Changed');
            expect(componentInstance.update).not.toHaveBeenCalled();
            expect(inlineEdit.saveStatus()).toBe('error');

            const context = { error, inlineEdit };

            expect(componentInstance.onSaveError).toHaveBeenCalledWith(context);
            expect(saveErrorHandler).toHaveBeenCalledWith(context);
        });

        it('should let saveErrorHandler override the handler provided for the application', async () => {
            vi.useFakeTimers();

            const providedHandler = vi.fn();
            const fixture = setup(TestWithSaveErrorHandler, [
                { provide: KBQ_INLINE_EDIT_SAVE_ERROR_HANDLER, useValue: providedHandler }
            ]);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(fixture.debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            document
                .querySelector<HTMLButtonElement>(
                    `${componentCssClasses.panel} ${componentCssClasses.terminalButtons} button`
                )!
                .click();
            fixture.detectChanges();
            componentInstance.request$.error(new Error('Server error'));
            fixture.detectChanges();

            expect(componentInstance.ownHandler).toHaveBeenCalledWith({
                error: expect.any(Error),
                inlineEdit: inlineEditDebugElement.componentInstance
            });
            expect(providedHandler).not.toHaveBeenCalled();
        });

        it('should restore the last saved value on rollback', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);
            const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;

            typeInControl(fixture, 'Changed');
            clickSave(fixture);
            componentInstance.request$.error(new Error('Server error'));
            fixture.detectChanges();

            inlineEdit.rollback();
            fixture.detectChanges();

            expect(componentInstance.control.value).toBe('Initial');
            expect(getViewText(inlineEditDebugElement)).toBe('Initial');
            expect(inlineEditDebugElement.classes['kbq-inline-edit_save-error']).toBeFalsy();
            expect(inlineEdit.saveStatus()).toBe('idle');
        });

        it('should roll back to the value of the last successful save', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);
            const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;

            typeInControl(fixture, 'Saved');
            clickSave(fixture);
            componentInstance.request$.next();
            fixture.detectChanges();

            componentInstance.request$ = new Subject<void>();
            await openEditMode(fixture);
            typeInControl(fixture, 'Rejected');
            clickSave(fixture);
            componentInstance.request$.error(new Error('Server error'));
            fixture.detectChanges();

            inlineEdit.rollback();
            fixture.detectChanges();

            expect(componentInstance.control.value).toBe('Saved');
        });

        it('should roll back an editor that has no form field', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithoutFormField);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(fixture.debugElement);
            const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            componentInstance.control.setValue('Changed');
            inlineEdit.commit();
            fixture.detectChanges();
            componentInstance.request$.error(new Error('Server error'));
            fixture.detectChanges();

            expect(inlineEdit.saveStatus()).toBe('error');

            inlineEdit.rollback();
            fixture.detectChanges();

            expect(componentInstance.control.value).toBe('Initial');
        });

        it('should ignore toggleMode while the request is in flight', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);
            const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;

            clickSave(fixture);

            inlineEdit.toggleMode();
            fixture.detectChanges();

            expect(inlineEditDebugElement.classes['kbq-inline-edit_view']).toBe(true);
            expect(componentInstance.saveHandler).toHaveBeenCalledTimes(1);

            componentInstance.request$.next();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(kbqInlineEditSaveProgressMinimumDuration);
        });

        it('should close the editor on rollback', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);
            const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;

            typeInControl(fixture, 'Rejected');
            clickSave(fixture);
            componentInstance.request$.error(new Error('Server error'));
            fixture.detectChanges();

            await openEditMode(fixture);
            inlineEdit.rollback();
            fixture.detectChanges();

            expect(inlineEditDebugElement.classes['kbq-inline-edit_view']).toBe(true);
            expect(componentInstance.control.value).toBe('Initial');
        });

        it('should not save on Enter from a control that runs its own action', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;

            await openEditMode(fixture);

            const cancelButton = document.querySelectorAll<HTMLButtonElement>(
                `${componentCssClasses.panel} ${componentCssClasses.terminalButtons} button`
            )[1];
            const event = createKeyboardEvent('keydown', ENTER, cancelButton, 'Enter');

            dispatchEvent(cancelButton, event);
            fixture.detectChanges();

            expect(event.defaultPrevented).toBe(false);
            expect(componentInstance.saveHandler).not.toHaveBeenCalled();
        });

        it('should let canSaveOnEnter opt back into saving from a button', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithCanSaveOnEnter);
            const { componentInstance } = fixture;

            getInlineEditDebugElement(fixture.debugElement).nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            const cancelButton = document.querySelectorAll<HTMLButtonElement>(
                `${componentCssClasses.panel} ${componentCssClasses.terminalButtons} button`
            )[1];

            dispatchEvent(cancelButton, createKeyboardEvent('keydown', ENTER, cancelButton, 'Enter'));
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(componentInstance.saved).toHaveBeenCalledTimes(1);
        });

        it('should finish a failed save after the inline edit is destroyed', async () => {
            vi.useFakeTimers();

            const saveErrorHandler = vi.fn();
            const fixture = setup(TestWithSaveHandler, [
                { provide: KBQ_INLINE_EDIT_SAVE_ERROR_HANDLER, useValue: saveErrorHandler }
            ]);
            const { componentInstance } = fixture;

            await openEditMode(fixture);
            clickSave(fixture);

            fixture.destroy();
            componentInstance.request$.error(new Error('Server error'));
            await vi.advanceTimersByTimeAsync(kbqInlineEditSaveProgressMinimumDuration);

            // The handler is a plain function, so it still reports; the output belongs to a view that is gone.
            expect(saveErrorHandler).toHaveBeenCalledTimes(1);
            expect(componentInstance.onSaveError).not.toHaveBeenCalled();
        });

        it('should finish a successful save after the inline edit is destroyed', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;

            await openEditMode(fixture);
            clickSave(fixture);

            fixture.destroy();
            componentInstance.request$.next();
            await vi.advanceTimersByTimeAsync(kbqInlineEditSaveProgressMinimumDuration);

            // The fail-on-console hook is what guards the point here: emitting `saved` on a destroyed output would
            // log NG0953 and fail this test.
            expect(componentInstance.subscriptions).toBe(1);
        });

        it('should let a broken saveHandler fail loudly instead of marking the value', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithUnboundSaveHandler);
            const inlineEditDebugElement = getInlineEditDebugElement(fixture.debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;

            expect(() => inlineEdit.commit()).toThrow(TypeError);

            fixture.detectChanges();

            // The editor stays open and nothing pretends the server refused the value.
            expect(inlineEdit.saveStatus()).toBe('idle');
            expect(inlineEditDebugElement.classes['kbq-inline-edit_save-error']).toBeFalsy();
            expect(inlineEditDebugElement.classes['kbq-inline-edit_edit']).toBe(true);
        });

        it('should not save a value the editor opened with', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithDefaultCompareWith);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(fixture.debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            document
                .querySelector<HTMLButtonElement>(
                    `${componentCssClasses.panel} ${componentCssClasses.terminalButtons} button`
                )!
                .click();
            fixture.detectChanges();

            expect(componentInstance.saveHandler).not.toHaveBeenCalled();
            expect(inlineEditDebugElement.classes['kbq-inline-edit_view']).toBe(true);
        });

        it('should save once the value differs', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithDefaultCompareWith);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(fixture.debugElement);

            inlineEditDebugElement.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            const input = getOverlayElement()!.querySelector('input')!;

            input.value = 'Changed';
            input.dispatchEvent(new Event('input'));
            fixture.detectChanges();

            document
                .querySelector<HTMLButtonElement>(
                    `${componentCssClasses.panel} ${componentCssClasses.terminalButtons} button`
                )!
                .click();
            fixture.detectChanges();

            expect(componentInstance.saveHandler).toHaveBeenCalledTimes(1);
        });

        it('should retry an unchanged value after a failed save', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithDefaultCompareWith);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = getInlineEditDebugElement(fixture.debugElement);
            const open = async () => {
                inlineEditDebugElement.nativeElement.click();
                fixture.detectChanges();
                await vi.advanceTimersByTimeAsync(0);
            };
            const save = () => {
                document
                    .querySelector<HTMLButtonElement>(
                        `${componentCssClasses.panel} ${componentCssClasses.terminalButtons} button`
                    )!
                    .click();
                fixture.detectChanges();
            };

            await open();

            const input = getOverlayElement()!.querySelector('input')!;

            input.value = 'Changed';
            input.dispatchEvent(new Event('input'));
            fixture.detectChanges();
            save();

            componentInstance.request$.error(new Error('Server error'));
            fixture.detectChanges();

            componentInstance.request$ = new Subject<void>();
            // Nothing changed since, but the server never accepted this value.
            await open();
            save();

            expect(componentInstance.saveHandler).toHaveBeenCalledTimes(2);
        });

        it('should repeat the request on retrySave and do nothing without a failed save', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);
            const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;

            clickSave(fixture);
            componentInstance.request$.error(new Error('Server error'));
            fixture.detectChanges();

            componentInstance.request$ = new Subject<void>();
            inlineEdit.retrySave();
            fixture.detectChanges();

            expect(componentInstance.saveHandler).toHaveBeenCalledTimes(2);
            expect(inlineEdit.saveStatus()).toBe('pending');

            componentInstance.request$.next();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(kbqInlineEditSaveProgressMinimumDuration);

            expect(componentInstance.update).toHaveBeenCalledTimes(1);
            expect(inlineEdit.saveStatus()).toBe('idle');

            inlineEdit.retrySave();

            expect(componentInstance.saveHandler).toHaveBeenCalledTimes(2);
        });

        it('should stay focusable but inert while the request is in flight', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);

            // The tab stop lives on the view content, which is where the widget semantics are.
            const viewContent = getViewContentDebugElement(fixture.debugElement).nativeElement;

            clickSave(fixture);
            await vi.advanceTimersByTimeAsync(kbqInlineEditSaveProgressDelay);
            fixture.detectChanges();

            expect(viewContent.getAttribute('tabindex')).toBe('0');

            inlineEditDebugElement.nativeElement.click();
            dispatchEvent(
                inlineEditDebugElement.nativeElement,
                createKeyboardEvent('keydown', ENTER, undefined, 'Enter')
            );
            fixture.detectChanges();

            expect(inlineEditDebugElement.classes['kbq-inline-edit_view']).toBe(true);

            componentInstance.request$.next();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(kbqInlineEditSaveProgressMinimumDuration);
            fixture.detectChanges();

            expect(viewContent.getAttribute('tabindex')).toBe('0');
        });

        it('should keep the failed state while the rejected value is edited again', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);
            const inlineEdit = inlineEditDebugElement.componentInstance as KbqInlineEdit;

            clickSave(fixture);
            componentInstance.request$.error(new Error('Server error'));
            fixture.detectChanges();

            await openEditMode(fixture);
            typeInControl(fixture, 'Fixed');

            expect(inlineEdit.saveStatus()).toBe('error');

            componentInstance.request$ = new Subject<void>();
            clickSave(fixture);

            expect(inlineEdit.saveStatus()).toBe('pending');

            componentInstance.request$.next();
            fixture.detectChanges();

            expect(inlineEdit.saveStatus()).toBe('idle');
            expect(getViewText(inlineEditDebugElement)).toBe('Fixed');
        });

        it('should treat an observable completing without values as success', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;
            const inlineEditDebugElement = await openEditMode(fixture);

            clickSave(fixture);
            componentInstance.request$.complete();
            fixture.detectChanges();

            expect(inlineEditDebugElement.classes['kbq-inline-edit_view']).toBe(true);
            expect(componentInstance.update).toHaveBeenCalledTimes(1);
        });

        it('should subscribe to the request once when the progress state is shown', async () => {
            vi.useFakeTimers();

            const fixture = setup(TestWithSaveHandler);
            const { componentInstance } = fixture;

            await openEditMode(fixture);
            clickSave(fixture);
            await vi.advanceTimersByTimeAsync(
                kbqInlineEditSaveProgressDelay + kbqInlineEditSaveProgressMinimumDuration
            );
            componentInstance.request$.next();
            fixture.detectChanges();

            expect(componentInstance.subscriptions).toBe(1);
            expect(componentInstance.update).toHaveBeenCalledTimes(1);
        });

        it('should close edit mode on tab out without waiting for the request', async () => {
            vi.useFakeTimers();

            // The editor closes with the key, not with the response, long before the request settles.
            const fixture = setup(TestWithSaveHandlerList);
            const { componentInstance } = fixture;
            const [first] = fixture.debugElement.queryAll(By.directive(KbqInlineEdit));

            first.nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            // The boundary is the panel's own last tabbable control, not a sentinel around it.
            const inputs = getOverlayElement()!.querySelectorAll<HTMLInputElement>('input');
            const tabEvent = dispatchTab(inputs[inputs.length - 1]);

            fixture.detectChanges();

            expect(tabEvent.defaultPrevented).toBe(true);
            expect(first.classes['kbq-inline-edit_view']).toBe(true);

            componentInstance.request$.next();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            expect(first.classes['kbq-inline-edit_save-error']).toBeFalsy();
        });
    });

    describe('with date and time pickers', () => {
        const openEditMode = async (fixture: ComponentFixture<unknown>) => {
            getInlineEditDebugElement(fixture.debugElement).nativeElement.click();
            await fixture.whenStable();
        };

        const getActionButton = (index: 0 | 1): HTMLButtonElement =>
            document.querySelectorAll<HTMLButtonElement>(
                `${componentCssClasses.panel} ${componentCssClasses.terminalButtons} button`
            )[index];

        it('should restore the form controls of the pickers on cancel', async () => {
            const fixture = setup(TestWithPickersInForm);
            const { form } = fixture.componentInstance;
            const { date, time } = form.getRawValue();

            await openEditMode(fixture);
            form.setValue({ date: DateTime.local(2030, 1, 2), time: DateTime.local(2030, 1, 2, 22, 15) });
            await fixture.whenStable();

            getActionButton(1).click();
            await fixture.whenStable();

            expect(form.controls.date.value).toBe(date);
            expect(form.controls.time.value).toBe(time);
        });

        it('should restore pickers bound with [value] on cancel', async () => {
            const fixture = setup(TestWithBoundPickers);
            const host = fixture.componentInstance;

            await openEditMode(fixture);

            const [datepickerElement, timepickerElement] = getOverlayElement()!.querySelectorAll('input');
            const texts = [datepickerElement.value, timepickerElement.value];

            host.datepicker().select(DateTime.local(2030, 1, 2));
            timepickerElement.value = '22:15';
            host.timepicker().onInput();
            await fixture.whenStable();

            const values = () => [host.datepickerInput().value()?.toISO(), host.timepicker().value()?.toISO()];

            expect(values()).toEqual([DateTime.local(2030, 1, 2).toISO(), expect.stringContaining('T22:15')]);

            getActionButton(1).click();
            await fixture.whenStable();

            expect(values()).toEqual([host.date.toISO(), host.time.toISO()]);
            expect([datepickerElement.value, timepickerElement.value]).toEqual(texts);
        });

        it('should not save a picker whose form control rejects its value before it is touched', async () => {
            const fixture = setup(TestWithPickersInForm);
            const { componentInstance } = fixture;
            // The second field: opening the editor focuses, and so touches, the first one.
            const { time } = componentInstance.form.controls;

            await openEditMode(fixture);
            time.setValue(null);
            await fixture.whenStable();

            expect(time.touched).toBe(false);

            getActionButton(0).click();
            await fixture.whenStable();

            expect(componentInstance.update).not.toHaveBeenCalled();
            expect(time.touched).toBe(true);
        });
    });

    describe('programmatic mode', () => {
        // The resize observer re-measures the offset a frame after the panel is attached, which would
        // mask a missing measurement. Silenced here so the assertions see the attach-time value only.
        const setupWithoutResizeObserver = () =>
            setup(TestWithProgrammaticMode, [
                { provide: SharedResizeObserver, useValue: { observe: () => new Subject<void>() } }
            ]);

        it('should open and close the editor from a two-way bound mode', () => {
            const fixture = setupWithoutResizeObserver();
            const { componentInstance, debugElement } = fixture;

            componentInstance.mode.set('edit');
            fixture.detectChanges();

            expect(document.querySelector(componentCssClasses.panel)).not.toBeNull();

            componentInstance.mode.set('view');
            fixture.detectChanges();

            expect(document.querySelector(componentCssClasses.panel)).toBeNull();

            getInlineEditDebugElement(debugElement).nativeElement.click();
            fixture.detectChanges();

            expect(componentInstance.mode()).toBe('edit');
        });

        it('should align the panel with the top of the view on an external mode write', () => {
            const fixture = setupWithoutResizeObserver();
            const { componentInstance, debugElement } = fixture;
            const inlineEdit = getInlineEditDebugElement(debugElement).componentInstance as any;

            componentInstance.mode.set('edit');
            fixture.detectChanges();

            expect(inlineEdit.overlayPositions[0]).toEqual({
                originX: 'start',
                originY: 'top',
                overlayX: 'start',
                overlayY: 'top'
            });
        });

        it('should show the value in view mode when mounted in edit mode', () => {
            const fixture = setup(TestStartingInEditMode);
            const { debugElement } = fixture;
            const inlineEdit = getInlineEditDebugElement(debugElement).componentInstance as KbqInlineEdit;

            expect(inlineEdit.mode()).toBe('edit');
            expect(inlineEdit.displayedValue()).toBe('Alpha');
            expect(getViewContentDebugElement(debugElement).nativeElement.textContent.trim()).toBe('Alpha');
        });
    });

    describe('overlay layer', () => {
        it('should render the edit panel of an inline edit inside the element into its overlay layer', () => {
            const fixture = setup(TestInOverlayLayer);

            getInlineEditDebugElement(fixture.debugElement).nativeElement.click();
            fixture.detectChanges();

            const overlayHost = getOverlayElement()!.parentElement!;

            expect(overlayHost.parentElement).toBe(
                fixture.nativeElement.querySelector('[kbqOverlayLayer] > .kbq-overlay-layer')
            );
        });

        // The panel is then inside the modal, which yields Escape only to a control that consumed it.
        it('should cancel on Escape inside a modal, and leave the next Escape to the modal', async () => {
            vi.useFakeTimers();

            const modalRef = TestBed.inject(KbqModalService).open({ kbqComponent: TestInOverlayLayer });
            const modalClosing = vi.fn();

            modalRef.beforeClose.subscribe(modalClosing);
            await vi.advanceTimersByTimeAsync(MODAL_ANIMATE_DURATION);

            const modal = modalRef.getElement();

            modal.querySelector<HTMLElement>('.kbq-inline-edit')!.click();
            await vi.runOnlyPendingTimersAsync();

            const input = modal.querySelector(`${componentCssClasses.panel} input`)!;

            dispatchKeyboardEvent(input, 'keydown', ESCAPE, undefined, 'Escape');
            await vi.runOnlyPendingTimersAsync();

            expect(modal.querySelector(componentCssClasses.panel)).toBeNull();
            expect(modalClosing).not.toHaveBeenCalled();

            dispatchKeyboardEvent(modal.querySelector('.kbq-inline-edit')!, 'keydown', ESCAPE, undefined, 'Escape');
            await vi.runOnlyPendingTimersAsync();

            expect(modalClosing).toHaveBeenCalledTimes(1);
        });
    });

    describe('displayed value', () => {
        const viewText = (debugElement: DebugElement): string =>
            getViewContentDebugElement(debugElement).nativeElement.textContent.trim();

        const inlineEditOf = (fixture: ComponentFixture<unknown>): KbqInlineEdit =>
            getInlineEditDebugElement(fixture.debugElement).componentInstance;

        const openEditMode = async (fixture: ComponentFixture<unknown>): Promise<void> => {
            getInlineEditDebugElement(fixture.debugElement).nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
        };

        const commitWithEnter = async (fixture: ComponentFixture<unknown>): Promise<void> => {
            const input = getOverlayElement()!.querySelector('input')!;

            dispatchKeyboardEvent(input, 'keydown', ENTER, input, 'Enter');
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();
        };

        const setBoth = (fixture: ComponentFixture<DisplayedValueHost>, next: string): void => {
            fixture.componentInstance.value.set(next);
            fixture.componentInstance.control.setValue(next);
        };

        it('should show the handler value after setup', () => {
            const fixture = setup(DisplayedValueHost);
            const edit = inlineEditOf(fixture);

            expect(edit.displayedValue()).toBe('Alpha');
            expect(viewText(fixture.debugElement)).toBe('Alpha');
        });

        it('should keep the opened value while edit mode is open', async () => {
            vi.useFakeTimers();

            const fixture = setup(DisplayedValueHost);
            const edit = inlineEditOf(fixture);

            await openEditMode(fixture);
            setBoth(fixture, 'Draft');
            fixture.detectChanges();

            expect(edit.mode()).toBe('edit');
            expect(edit.displayedValue()).toBe('Alpha');
        });

        it('should keep edit mode open while an async validator is pending and when it rejects', async () => {
            vi.useFakeTimers();

            const fixture = setup(AsyncValidationHost);
            const edit = inlineEditOf(fixture);

            await openEditMode(fixture);

            const show = vi.spyOn(edit['tooltipTrigger'](), 'show');

            fixture.componentInstance.set('taken');
            await commitWithEnter(fixture);

            expect(edit.mode()).toBe('edit');
            expect(edit.displayedValue()).toBe('Alpha');
            expect(show).not.toHaveBeenCalled();

            await vi.advanceTimersByTimeAsync(1000);
            fixture.detectChanges();

            expect(edit.mode()).toBe('edit');
            expect(edit.displayedValue()).toBe('Alpha');
            expect(show).toHaveBeenCalled();
        });

        it('should ignore Escape while an async validator is pending', async () => {
            vi.useFakeTimers();

            const fixture = setup(AsyncValidationHost);
            const edit = inlineEditOf(fixture);

            await openEditMode(fixture);
            fixture.componentInstance.set('taken');
            await commitWithEnter(fixture);

            const input = getOverlayElement()!.querySelector('input')!;

            dispatchKeyboardEvent(input, 'keydown', ESCAPE, input, 'Escape');
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(edit.mode()).toBe('edit');
            expect(fixture.componentInstance.control.value).toBe('taken');

            await vi.advanceTimersByTimeAsync(1000);
            fixture.detectChanges();

            dispatchKeyboardEvent(input, 'keydown', ESCAPE, input, 'Escape');
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(edit.mode()).toBe('view');
            expect(fixture.componentInstance.control.value).toBe('Alpha');
        });

        it('should publish the value once an async validator accepts it', async () => {
            vi.useFakeTimers();

            const fixture = setup(AsyncValidationHost);
            const edit = inlineEditOf(fixture);

            await openEditMode(fixture);
            fixture.componentInstance.set('Beta');
            await commitWithEnter(fixture);
            await vi.advanceTimersByTimeAsync(1000);
            fixture.detectChanges();

            expect(edit.mode()).toBe('view');
            expect(edit.displayedValue()).toBe('Beta');
        });

        it('should not close from an async result after the value has changed', async () => {
            vi.useFakeTimers();

            const fixture = setup(AsyncValidationHost);
            const edit = inlineEditOf(fixture);

            await openEditMode(fixture);
            fixture.componentInstance.set('Beta');
            await commitWithEnter(fixture);
            fixture.componentInstance.set('Gamma');
            await vi.advanceTimersByTimeAsync(1000);
            fixture.detectChanges();

            expect(edit.mode()).toBe('edit');
            expect(edit.displayedValue()).toBe('Alpha');
        });

        it('should keep the opened value when the commit is invalid', async () => {
            vi.useFakeTimers();

            const fixture = setup(DisplayedValueHost);
            const { componentInstance } = fixture;
            const edit = inlineEditOf(fixture);

            componentInstance.control.addValidators(Validators.required);
            componentInstance.control.updateValueAndValidity();
            await openEditMode(fixture);
            setBoth(fixture, '');
            await commitWithEnter(fixture);

            expect(edit.mode()).toBe('edit');
            expect(edit.displayedValue()).toBe('Alpha');
        });

        it('should publish the draft in the same check that returns to view mode', async () => {
            vi.useFakeTimers();

            const fixture = setup(DisplayedValueHost);
            const edit = inlineEditOf(fixture);

            await openEditMode(fixture);
            setBoth(fixture, 'Beta');

            const input = getOverlayElement()!.querySelector('input')!;

            dispatchKeyboardEvent(input, 'keydown', ENTER, input, 'Enter');
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(edit.mode()).toBe('view');
            expect(edit.displayedValue()).toBe('Beta');
        });

        it('should show the committed value while the save has not emitted', async () => {
            vi.useFakeTimers();

            const request$ = new Subject<unknown>();
            const fixture = setup(DisplayedValueHost);
            const { componentInstance } = fixture;
            const edit = inlineEditOf(fixture);

            componentInstance.saveHandler = () => request$;
            fixture.detectChanges();
            await openEditMode(fixture);
            setBoth(fixture, 'Beta');
            await commitWithEnter(fixture);

            expect(viewText(fixture.debugElement)).toBe('Beta');
            expect(['pending', 'progress']).toContain(edit.saveStatus());
        });

        it('should keep the rejected value until rollback restores the last saved value', async () => {
            vi.useFakeTimers();

            const request$ = new Subject<unknown>();
            const fixture = setup(DisplayedValueHost);
            const { componentInstance } = fixture;
            const edit = inlineEditOf(fixture);

            componentInstance.saveHandler = () => request$;
            fixture.detectChanges();
            await openEditMode(fixture);
            setBoth(fixture, 'Beta');
            await commitWithEnter(fixture);

            request$.error(new Error('Server error'));
            fixture.detectChanges();

            expect(viewText(fixture.debugElement)).toBe('Beta');
            expect(componentInstance.saved).not.toHaveBeenCalled();

            edit.rollback();
            fixture.detectChanges();

            expect(edit.displayedValue()).toBe('Alpha');
            expect(componentInstance.control.value).toBe('Alpha');
            expect(componentInstance.saved).not.toHaveBeenCalled();
        });

        it('should show the opened value when escape cancels the draft', async () => {
            vi.useFakeTimers();

            const fixture = setup(DisplayedValueHost);

            await openEditMode(fixture);
            setBoth(fixture, 'Discard');

            const input = getOverlayElement()!.querySelector('input')!;

            dispatchKeyboardEvent(input, 'keydown', ESCAPE, input, 'Escape');
            fixture.detectChanges();

            expect(viewText(fixture.debugElement)).toBe('Alpha');
        });

        it('should follow an external write while idle and ignore one after a rejected save', async () => {
            vi.useFakeTimers();

            const request$ = new Subject<unknown>();
            const fixture = setup(DisplayedValueHost);
            const { componentInstance } = fixture;
            const edit = inlineEditOf(fixture);

            setBoth(fixture, 'Outside');
            fixture.detectChanges();

            expect(edit.displayedValue()).toBe('Outside');

            componentInstance.saveHandler = () => request$;
            fixture.detectChanges();
            await openEditMode(fixture);
            setBoth(fixture, 'Beta');
            await commitWithEnter(fixture);
            request$.error(new Error('Server error'));
            fixture.detectChanges();

            expect(edit.saveStatus()).toBe('error');
            expect(viewText(fixture.debugElement)).toBe('Beta');

            setBoth(fixture, 'Outside');
            fixture.detectChanges();

            expect(edit.saveStatus()).toBe('error');
            expect(viewText(fixture.debugElement)).toBe('Beta');
        });

        it('should keep the committed array after returning to view mode without a value handler', async () => {
            vi.useFakeTimers();

            const fixture = setup(DisplayedValueWithoutHandlerHost);
            const edit = inlineEditOf(fixture);

            await openEditMode(fixture);
            fixture.componentInstance.control.setValue('Beta');

            const input = getOverlayElement()!.querySelector('input')!;

            dispatchKeyboardEvent(input, 'keydown', ENTER, input, 'Enter');
            await vi.advanceTimersByTimeAsync(0);
            fixture.detectChanges();

            expect(edit.mode()).toBe('view');
            expect(edit.displayedValue()).toEqual(['Beta']);
        });

        it('should keep the committed array after a successful save without a value handler', async () => {
            vi.useFakeTimers();

            const request$ = new Subject<unknown>();
            const fixture = setup(DisplayedValueWithoutHandlerHost);
            const { componentInstance } = fixture;
            const edit = inlineEditOf(fixture);

            componentInstance.saveHandler = () => request$;
            fixture.detectChanges();
            await openEditMode(fixture);
            componentInstance.control.setValue('Beta');
            await commitWithEnter(fixture);

            request$.next(undefined);
            fixture.detectChanges();

            expect(edit.saveStatus()).toBe('idle');
            expect(edit.displayedValue()).toEqual(['Beta']);
        });

        it('should restore the opened array on rollback without a value handler', async () => {
            vi.useFakeTimers();

            const request$ = new Subject<unknown>();
            const fixture = setup(DisplayedValueWithoutHandlerHost);
            const { componentInstance } = fixture;
            const edit = inlineEditOf(fixture);

            componentInstance.saveHandler = () => request$;
            fixture.detectChanges();
            await openEditMode(fixture);
            componentInstance.control.setValue('Beta');
            await commitWithEnter(fixture);

            request$.error(new Error('Server error'));
            fixture.detectChanges();

            edit.rollback();

            expect(edit.displayedValue()).toEqual(['Alpha']);
            expect(componentInstance.control.value).toBe('Alpha');

            fixture.detectChanges();

            expect(edit.displayedValue()).toEqual(['Alpha']);
            expect(componentInstance.control.value).toBe('Alpha');
        });

        it('should ignore an external control write while idle without a value handler', () => {
            const fixture = setup(DisplayedValueWithoutHandlerHost);
            const edit = inlineEditOf(fixture);
            const before = edit.displayedValue();

            fixture.componentInstance.control.setValue('Outside');
            fixture.detectChanges();

            expect(edit.saveStatus()).toBe('idle');
            expect(edit.displayedValue()).toBe(before);
        });
    });

    describe('view template', () => {
        it('should render the view template from the displayed value and keep it while the input changes', async () => {
            vi.useFakeTimers();

            const fixture = setup(ViewTemplateHost);
            const fromTemplate = (): string | undefined =>
                fixture.nativeElement.querySelector('.from-template')?.textContent?.trim();

            expect(fromTemplate()).toBe('Alpha');

            getInlineEditDebugElement(fixture.debugElement).nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);

            fixture.componentInstance.value.set('Draft');
            fixture.componentInstance.control.setValue('Draft');
            fixture.detectChanges();

            expect(getInlineEditDebugElement(fixture.debugElement).componentInstance.mode()).toBe('edit');
            expect(fromTemplate()).toBe('Alpha');
        });

        it('should keep an element view template projecting its own markup', () => {
            const fixture = setup(DisplayedValueHost);
            const projected: HTMLElement | null = getViewContentDebugElement(
                fixture.debugElement
            ).nativeElement.querySelector('[kbqInlineEditViewMode]');

            expect(projected?.tagName).toBe('DIV');
            expect(projected?.textContent?.trim()).toBe('Alpha');
            expect(fixture.nativeElement.querySelector('.from-template')).toBeNull();
        });
    });

    describe('edit host', () => {
        const open = async (fixture: ComponentFixture<EditHostSpec>): Promise<void> => {
            getInlineEditDebugElement(fixture.debugElement).nativeElement.click();
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
        };

        const cancel = async (fixture: ComponentFixture<EditHostSpec>): Promise<void> => {
            const overlay = getOverlayElement()!;

            dispatchKeyboardEvent(overlay, 'keydown', ESCAPE, overlay, 'Escape');
            fixture.detectChanges();
            await vi.advanceTimersByTimeAsync(0);
        };

        it('should keep the edit host mounted across open and cancel', async () => {
            vi.useFakeTimers();
            EditHostProbe.constructions = 0;

            const fixture = setup(EditHostSpec);
            const inlineEdit = (): HTMLElement => getInlineEditDebugElement(fixture.debugElement).nativeElement;
            const probe = (): HTMLElement | null => document.querySelector('edit-host-probe');

            expect(inlineEdit().contains(probe())).toBe(true);
            expect(EditHostProbe.constructions).toBe(1);

            await open(fixture);

            expect(EditHostProbe.constructions).toBe(1);
            expect(document.querySelector('.kbq-inline-edit__control-container')?.contains(probe())).toBe(true);
            expect(probe()?.closest('.kbq-inline-edit__edit-host')?.hasAttribute('hidden')).toBe(false);

            await cancel(fixture);

            expect(getOverlayElement()).toBeNull();
            expect(EditHostProbe.constructions).toBe(1);
            expect(inlineEdit().contains(probe())).toBe(true);
            expect(probe()?.closest('.kbq-inline-edit__edit-host')?.hasAttribute('hidden')).toBe(true);

            await open(fixture);

            expect(EditHostProbe.constructions).toBe(1);
        });
    });
});

/** Field bag shared by the hosts below. Not a directive: nothing here needs Angular to see it. */
class BaseTestComponent {
    readonly showActions = signal(false);
}

@Component({
    selector: 'name',
    imports: [
        FormsModule,
        KbqInputModule,
        KbqInlineEditModule
    ],
    template: `
        <kbq-inline-edit
            overlayPanelClass="test-custom-inline-edit-panel"
            [showActions]="showActions()"
            (saved)="update()"
            (canceled)="cancel()"
            (modeChange)="onModeChange($event)"
        >
            @if (showLabel()) {
                <kbq-label>Label</kbq-label>
            }

            <div kbqInlineEditViewMode>
                @if (displayValue().length) {
                    {{ displayValue() }}
                } @else {
                    <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                }
            </div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [placeholder]="placeholder" [(ngModel)]="value" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestComponent extends BaseTestComponent {
    value = '';
    readonly currentMode = signal('view');
    readonly placeholder = 'Placeholder';
    readonly displayValue = signal(this.value);
    readonly showLabel = signal(false);
    cancel = vi.fn();

    update(): void {
        this.displayValue.set(this.value);
    }

    toggleLabelVisibility() {
        this.showLabel.update((state) => !state);
    }

    onModeChange($event: 'edit' | 'view') {
        this.currentMode.set($event);
    }
}
@Component({
    selector: 'name',
    imports: [
        FormsModule,
        KbqInlineEditModule,
        KbqTextareaModule,
        KbqDropdownModule,
        KbqIconModule
    ],
    template: `
        <kbq-inline-edit [showActions]="showActions()" (saved)="update()">
            <kbq-dropdown #dropdown="kbqDropdown">
                <button kbq-dropdown-item>TEST</button>
            </kbq-dropdown>
            <i
                kbqInlineEditMenu
                kbq-icon-button="kbq-ellipsis-vertical_16"
                aria-label="Actions"
                color="contrast-fade"
                [kbqDropdownTriggerFor]="dropdown"
            ></i>
            <div kbqInlineEditViewMode>
                @let viewValue = displayValue();
                @if (viewValue) {
                    <span>{{ viewValue }}</span>
                } @else {
                    <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                }
            </div>
            <kbq-form-field kbqInlineEditEditMode>
                <textarea kbqTextarea [placeholder]="placeholder" [(ngModel)]="value"></textarea>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithMenu extends BaseTestComponent {
    value = '';
    readonly currentMode = signal('view');
    readonly placeholder = 'Placeholder';
    readonly displayValue = signal(this.value);
    readonly showLabel = signal(false);

    update(): void {
        this.displayValue.set(this.value);
    }

    onModeChange($event: 'edit' | 'view') {
        this.currentMode.set($event);
    }

    cancel() {}
}

@Component({
    selector: 'name',
    imports: [
        FormsModule,
        KbqInlineEditModule,
        KbqTextareaModule
    ],
    template: `
        <kbq-inline-edit
            [showActions]="showActions()"
            (saved)="update()"
            (canceled)="cancel()"
            (modeChange)="onModeChange($event)"
        >
            @if (showLabel()) {
                <kbq-label>Label</kbq-label>
            }

            <div kbqInlineEditViewMode>
                @if (displayValue().length) {
                    {{ displayValue() }}
                } @else {
                    <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                }
            </div>
            <kbq-form-field kbqInlineEditEditMode>
                <textarea kbqTextarea [placeholder]="placeholder" [(ngModel)]="value"></textarea>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithTextareaControl extends BaseTestComponent {
    value = '';
    readonly currentMode = signal('view');
    readonly placeholder = 'Placeholder';
    readonly displayValue = signal(this.value);
    readonly showLabel = signal(false);
    cancel = vi.fn();

    update(): void {
        this.displayValue.set(this.value);
    }

    onModeChange($event: 'edit' | 'view') {
        this.currentMode.set($event);
    }
}

@Component({
    selector: 'name',
    imports: [
        FormsModule,
        KbqInlineEditModule,
        KbqTextareaModule,
        ReactiveFormsModule
    ],
    template: `
        <kbq-inline-edit
            [showActions]="showActions()"
            (saved)="update()"
            (canceled)="cancel()"
            (modeChange)="onModeChange($event)"
        >
            @if (showLabel()) {
                <kbq-label>Label</kbq-label>
            }

            <div kbqInlineEditViewMode>
                @if (displayValue()) {
                    {{ displayValue() }}
                } @else {
                    <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                }
            </div>
            <kbq-form-field kbqInlineEditEditMode>
                <textarea kbqTextarea [placeholder]="placeholder" [formControl]="control"></textarea>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithValidatedControl extends BaseTestComponent {
    control = new FormControl('', Validators.required);
    readonly currentMode = signal('view');
    readonly placeholder = 'Placeholder';
    readonly displayValue = signal(this.control.value);
    readonly showLabel = signal(false);

    update(): void {
        this.displayValue.set(this.control.value);
    }

    onModeChange($event: 'edit' | 'view') {
        this.currentMode.set($event);
    }

    cancel() {}
}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit [interactiveSelectors]="interactiveSelectors()" (modeChange)="onModeChange($event)">
            <div kbqInlineEditViewMode>
                <a data-testid="link" href="#">link</a>
                <span data-testid="text">plain text</span>
                <button data-testid="button" type="button">button</button>
            </div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithClickableContent {
    readonly interactiveSelectors = signal<string[]>(['a', 'kbq-tag']);

    onModeChange(_event: 'edit' | 'view') {}
}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule, KbqTagsModule],
    template: `
        <kbq-inline-edit (modeChange)="onModeChange($event)">
            <div kbqInlineEditViewMode>
                <kbq-tag-list>
                    <kbq-tag value="critical">Critical</kbq-tag>
                    <kbq-tag value="high">High</kbq-tag>
                </kbq-tag-list>
            </div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithTagContent {
    onModeChange(_event: 'edit' | 'view') {}
}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule, KbqTagsModule, KbqIconModule],
    template: `
        <kbq-inline-edit (modeChange)="onModeChange($event)">
            <i aria-label="Reset" kbqInlineEditMenu kbq-icon-button="kbq-undo_16" color="contrast-fade"></i>
            <kbq-label>
                Tags
                <i aria-label="About" data-testid="label-action" kbq-icon-button="kbq-circle-info_16"></i>
            </kbq-label>

            <div kbqInlineEditViewMode>Critical</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithLabelAction {
    onModeChange(_event: 'edit' | 'view') {}
}

@Component({
    selector: 'name',
    imports: [
        FormsModule,
        KbqInlineEditModule,
        KbqOptionModule,
        KbqSelectModule
    ],
    template: `
        <kbq-inline-edit
            [showActions]="showActions()"
            (saved)="update()"
            (canceled)="cancel()"
            (modeChange)="onModeChange($event)"
        >
            @if (showLabel()) {
                <kbq-label>Label</kbq-label>
            }

            <div kbqInlineEditViewMode>
                @if (displayValue().length) {
                    {{ displayValue() }}
                } @else {
                    <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                }
            </div>
            <kbq-form-field kbqInlineEditEditMode>
                <kbq-select placeholder="Placeholder" [(ngModel)]="selected">
                    <kbq-cleaner />
                    @for (option of options; track option) {
                        <kbq-option [value]="option">{{ option }}</kbq-option>
                    }
                </kbq-select>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithSelect extends BaseTestComponent {
    readonly options = Array.from({ length: 5 }).map((_, i) => `Option #${i}`);
    readonly selected = model(this.options[0]);

    value = '';
    readonly placeholder = 'Placeholder';
    readonly currentMode = signal('view');
    readonly displayValue = signal(this.value);
    readonly showLabel = signal(false);
    cancel = vi.fn();

    update(): void {
        this.displayValue.set(this.value);
    }

    toggleLabelVisibility() {
        this.showLabel.update((state) => !state);
    }

    onModeChange($event: 'edit' | 'view') {
        this.currentMode.set($event);
    }
}

@Component({
    selector: 'name',
    imports: [
        FormsModule,
        KbqInlineEditModule,
        KbqOptionModule,
        KbqSelectModule
    ],
    template: `
        <kbq-inline-edit #inlineEdit="kbqInlineEdit">
            <div kbqInlineEditViewMode>{{ selected() }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <kbq-select placeholder="Placeholder" [(ngModel)]="selected" (selectionChange)="inlineEdit.commit()">
                    @for (option of options; track option) {
                        <kbq-option [value]="option">{{ option }}</kbq-option>
                    }
                </kbq-select>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithSelectAutoCommit {
    readonly options = Array.from({ length: 5 }).map((_, i) => `Option #${i}`);
    readonly selected = model(this.options[0]);
}

@Component({
    selector: 'name',
    imports: [
        FormsModule,
        KbqInlineEditModule,
        KbqOptionModule,
        KbqSelectModule
    ],
    template: `
        <kbq-inline-edit>
            <div kbqInlineEditViewMode>{{ selected().join(', ') }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <kbq-select multiple placeholder="Placeholder" [(ngModel)]="selected">
                    @for (option of options; track option) {
                        <kbq-option [value]="option">{{ option }}</kbq-option>
                    }
                </kbq-select>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithMultiSelect {
    readonly options = Array.from({ length: 5 }).map((_, i) => `Option #${i}`);
    readonly selected = model([this.options[0]]);
}

@Component({
    selector: 'name',
    imports: [KbqInlineEditModule, KbqOptionModule, KbqSelectModule],
    template: `
        <kbq-inline-edit [showActions]="true">
            <div kbqInlineEditViewMode>{{ selected }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <kbq-select placeholder="Placeholder" [(value)]="selected">
                    @for (option of options; track option) {
                        <kbq-option [value]="option">{{ option }}</kbq-option>
                    }
                </kbq-select>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithSelectWithoutForms {
    readonly options = Array.from({ length: 5 }).map((_, i) => `Option #${i}`);
    selected = this.options[0];
}

@Component({
    selector: 'name',
    imports: [ReactiveFormsModule, KbqFormFieldModule, KbqInlineEditModule, KbqTextareaModule, KbqTooltipTrigger],
    template: `
        <kbq-inline-edit showActions [validationTooltip]="validationTooltip()" (saved)="update()">
            <div kbqInlineEditViewMode>{{ control.value }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <textarea kbqTextarea [formControl]="control"></textarea>
                <span data-testid="projected-tooltip" kbqTooltip="Extra info">Extra</span>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithDynamicValidationTooltip {
    readonly control = new FormControl('', Validators.required);
    readonly validationTooltip = signal('');

    update() {}
}

@Component({
    selector: 'name',
    imports: [
        ReactiveFormsModule,
        KbqInputModule,
        KbqInlineEditModule
    ],
    template: `
        <kbq-inline-edit
            [showActions]="showActions()"
            (saved)="update()"
            (canceled)="cancel()"
            (modeChange)="onModeChange($event)"
        >
            <div kbqInlineEditViewMode>
                @if (displayValue()) {
                    {{ displayValue() }}
                } @else {
                    <span kbqInlineEditPlaceholder>{{ placeholder }}</span>
                }
            </div>
            <form novalidate kbqInlineEditEditMode [formGroup]="form">
                <kbq-form-field>
                    <input kbqInput formControlName="firstName" />
                </kbq-form-field>
                <kbq-form-field>
                    <input kbqInput formControlName="lastName" />
                </kbq-form-field>
            </form>
        </kbq-inline-edit>
    `
})
export class TestWithMultipleFormFields extends BaseTestComponent {
    readonly placeholder = 'Placeholder';
    readonly displayValue = signal('');
    readonly form = new FormGroup({
        firstName: new FormControl('John', Validators.required),
        lastName: new FormControl('Doe', Validators.required)
    });
    update = vi.fn();
    cancel = vi.fn();

    onModeChange(_$event: 'edit' | 'view') {}
}

@Component({
    selector: 'name',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit [getValueHandler]="getValueHandler" (canceled)="cancel()">
            <div kbqInlineEditViewMode>{{ control.value }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithMoreValuesThanFormFields {
    readonly control = new FormControl('Initial');
    readonly cancel = vi.fn();

    readonly getValueHandler = () => ['First', 'Second'];
}

@Component({
    selector: 'name',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit
            [showActions]="showActions()"
            [compareWith]="null"
            [saveHandler]="saveHandler"
            (saved)="update()"
            (saveError)="onSaveError($event)"
        >
            <!-- View mode renders the control itself: edit mode closes before the server answers. -->
            <div kbqInlineEditViewMode>{{ control.value }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithSaveHandler {
    readonly showActions = signal(true);
    readonly control = new FormControl('Initial', { nonNullable: true });
    request$ = new Subject<void>();
    subscriptions = 0;
    readonly saveHandler = vi.fn(() =>
        defer(() => {
            this.subscriptions++;

            return this.request$;
        })
    );
    update = vi.fn();
    onSaveError = vi.fn();
}

@Component({
    selector: 'name',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit showActions [compareWith]="null" [saveHandler]="saveHandler" [saveErrorHandler]="ownHandler">
            <div kbqInlineEditViewMode>{{ control.value }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithSaveErrorHandler {
    readonly control = new FormControl('Initial', { nonNullable: true });
    readonly request$ = new Subject<void>();
    readonly ownHandler = vi.fn();

    readonly saveHandler = () => this.request$;
}

@Component({
    selector: 'name',
    imports: [KbqInlineEditModule],
    template: `
        <kbq-inline-edit
            [saveHandler]="saveHandler"
            [getValueHandler]="getValueHandler"
            [setValueHandler]="setValueHandler"
        >
            <div kbqInlineEditViewMode>{{ control.value }}</div>
            <div kbqInlineEditEditMode>editor</div>
        </kbq-inline-edit>
    `
})
export class TestWithoutFormField {
    readonly control = new FormControl('Initial', { nonNullable: true });
    readonly request$ = new Subject<void>();

    readonly saveHandler = () => this.request$;

    readonly getValueHandler = () => this.control.value;

    readonly setValueHandler = (value: string) => this.control.setValue(value);
}

@Component({
    selector: 'name',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit [compareWith]="null" [saveHandler]="saveHandler">
            <div kbqInlineEditViewMode>{{ control.value }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>

        <kbq-inline-edit>
            <div kbqInlineEditViewMode>{{ nextControl.value }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="nextControl" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithSaveHandlerList {
    readonly control = new FormControl('First', { nonNullable: true });
    readonly nextControl = new FormControl('Second', { nonNullable: true });
    readonly request$ = new Subject<void>();

    readonly saveHandler = () => this.request$;
}

@Component({
    selector: 'name',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit showActions [compareWith]="null" [canSaveOnEnter]="canSaveOnEnter" (saved)="saved()">
            <div kbqInlineEditViewMode>{{ control.value }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithCanSaveOnEnter {
    readonly control = new FormControl('Initial', { nonNullable: true });
    saved = vi.fn();

    readonly canSaveOnEnter = () => true;
}

@Component({
    selector: 'name',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit [compareWith]="null" [saveHandler]="saveHandler">
            <div kbqInlineEditViewMode>{{ control.value }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithUnboundSaveHandler {
    readonly control = new FormControl('Initial', { nonNullable: true });
    readonly request$ = new Subject<void>();

    /** Mimics `[saveHandler]="saveOnServer"`: the template hands the method over without its receiver. */
    readonly saveHandler = this.saveOnServer;

    private saveOnServer(): Observable<void> {
        return this.request$;
    }
}

@Component({
    selector: 'name',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit showActions [saveHandler]="saveHandler">
            <div kbqInlineEditViewMode>{{ control.value }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithDefaultCompareWith {
    readonly control = new FormControl('Initial', { nonNullable: true });
    request$ = new Subject<void>();
    readonly saveHandler = vi.fn(() => defer(() => this.request$));
}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit aria-label="Assignee">
            <div kbqInlineEditViewMode>John</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithAriaLabel {}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit disabled>
            <div kbqInlineEditViewMode>John</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestDisabled {}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule, KbqTagsModule],
    template: `
        <kbq-inline-edit>
            <div kbqInlineEditViewMode>First</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput />
            </kbq-form-field>
        </kbq-inline-edit>

        <kbq-inline-edit>
            <div kbqInlineEditViewMode>
                <kbq-tag-list>
                    <kbq-tag value="critical">Critical</kbq-tag>
                </kbq-tag-list>
            </div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithTwoFields {}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <button type="button">before</button>

        <kbq-inline-edit>
            <div kbqInlineEditViewMode>John</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput />
            </kbq-form-field>
        </kbq-inline-edit>

        <button type="button">middle</button>
        <button type="button">after</button>
    `
})
export class TestWithSurroundingControls {}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule, KbqTagsModule],
    template: `
        <kbq-inline-edit>
            <div kbqInlineEditViewMode>
                @if (loaded()) {
                    <kbq-tag-list>
                        <kbq-tag value="critical">Critical</kbq-tag>
                    </kbq-tag-list>
                } @else {
                    <span kbqInlineEditPlaceholder>Not set</span>
                }
            </div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithLateContent {
    readonly loaded = signal(false);
}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <a href="#">
            <kbq-inline-edit (modeChange)="onModeChange($event)">
                <div kbqInlineEditViewMode><span data-testid="text">value</span></div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput />
                </kbq-form-field>
            </kbq-inline-edit>
        </a>
    `
})
export class TestWithInteractiveAncestor {
    onModeChange(_event: 'edit' | 'view') {}
}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit [(mode)]="mode">
            <div kbqInlineEditViewMode>{{ value() }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [(ngModel)]="value" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithProgrammaticMode {
    readonly value = model('value');

    readonly mode = signal<KbqInlineEditMode>('view');
}

@Component({
    selector: 'starting-in-edit-mode',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit #edit="kbqInlineEdit" [getValueHandler]="read" [setValueHandler]="write" [(mode)]="mode">
            <div kbqInlineEditViewMode>{{ edit.displayedValue() }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [(ngModel)]="value" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestStartingInEditMode {
    value = 'Alpha';
    readonly mode = signal<KbqInlineEditMode>('edit');

    readonly read = () => this.value;

    readonly write = (next: unknown): void => {
        this.value = typeof next === 'string' ? next : '';
    };
}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule, KbqOverlayLayer],
    template: `
        <div kbqOverlayLayer>
            <kbq-inline-edit>
                <div kbqInlineEditViewMode>{{ value }}</div>
                <kbq-form-field kbqInlineEditEditMode>
                    <input kbqInput [(ngModel)]="value" />
                </kbq-form-field>
            </kbq-inline-edit>
        </div>
    `
})
export class TestInOverlayLayer {
    value = 'value';
}

@Component({
    selector: 'name',
    imports: [
        ReactiveFormsModule,
        KbqLuxonDateModule,
        KbqFormFieldModule,
        KbqInlineEditModule,
        KbqDatepickerModule,
        KbqTimepickerModule
    ],
    template: `
        <kbq-inline-edit showActions (saved)="update()">
            <div kbqInlineEditViewMode>View</div>
            <form kbqInlineEditEditMode [formGroup]="form">
                <kbq-form-field>
                    <input formControlName="date" [kbqDatepicker]="datepicker" />
                    <kbq-datepicker #datepicker />
                </kbq-form-field>
                <kbq-form-field>
                    <input kbqTimepicker formControlName="time" />
                </kbq-form-field>
            </form>
        </kbq-inline-edit>
    `
})
export class TestWithPickersInForm {
    readonly form = new FormGroup({
        date: new FormControl<DateTime | null>(DateTime.local(2024, 5, 17), Validators.required),
        time: new FormControl<DateTime | null>(DateTime.local(2024, 5, 17, 10, 30), Validators.required)
    });
    update = vi.fn();
}

@Component({
    selector: 'name',
    imports: [ReactiveFormsModule, KbqFormFieldModule, KbqInlineEditModule, KbqInputModule, KbqTagsModule],
    template: `
        <kbq-inline-edit (saved)="saved()">
            <div kbqInlineEditViewMode>{{ control.value.join(', ') }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <kbq-tag-list #tagList kbqInlineEditTagList [formControl]="control">
                    <input kbqInput [kbqTagInputFor]="tagList" />
                </kbq-tag-list>
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestWithTagInputInEdit {
    readonly control = new FormControl<string[]>([], { nonNullable: true });
    readonly saved = vi.fn();
}

@Component({
    selector: 'name',
    imports: [KbqLuxonDateModule, KbqFormFieldModule, KbqInlineEditModule, KbqDatepickerModule, KbqTimepickerModule],
    template: `
        <kbq-inline-edit showActions>
            <div kbqInlineEditViewMode>View</div>
            <div kbqInlineEditEditMode>
                <kbq-form-field>
                    <input [kbqDatepicker]="datepicker" [value]="date" />
                    <kbq-datepicker #datepicker />
                </kbq-form-field>
                <kbq-form-field>
                    <input kbqTimepicker [value]="time" />
                </kbq-form-field>
            </div>
        </kbq-inline-edit>
    `
})
export class TestWithBoundPickers {
    readonly datepicker = viewChild.required<KbqDatepicker<DateTime>>(KbqDatepicker);
    readonly datepickerInput = viewChild.required<KbqDatepickerInput<DateTime>>(KbqDatepickerInput);
    readonly timepicker = viewChild.required<KbqTimepicker<DateTime>>(KbqTimepicker);

    readonly date = DateTime.local(2024, 5, 17);
    readonly time = DateTime.local(2024, 5, 17, 10, 30);
}

@Component({
    selector: 'name',
    imports: [FormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit>
            <div kbqInlineEditViewMode>{{ value }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [(ngModel)]="value" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
export class TestInlineEditDrivenByEffect {
    readonly inlineEdit = viewChild.required(KbqInlineEdit);

    readonly commit = signal(false);
    value = 'Value';
    runs = 0;

    constructor() {
        effect(() => {
            // Capped, so that a regression fails instead of hanging.
            if (!this.commit() || this.runs === 10) return;

            this.runs++;
            this.inlineEdit().commit();
        });
    }
}

@Component({
    selector: 'async-validation-host',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit #edit="kbqInlineEdit" validationTooltip="Taken" [getValueHandler]="read">
            <div kbqInlineEditViewMode>{{ edit.displayedValue() }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class AsyncValidationHost {
    readonly value = signal('Alpha');
    readonly control = new FormControl('Alpha', {
        nonNullable: true,
        asyncValidators: (control: AbstractControl<string>) =>
            of(control.value).pipe(
                delay(1000),
                map((next) => (next === 'taken' ? { taken: true } : null))
            )
    });

    readonly read = (): string => this.value();

    set(next: string): void {
        this.value.set(next);
        this.control.setValue(next);
    }
}

@Component({
    selector: 'displayed-value-host',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit
            #edit="kbqInlineEdit"
            [getValueHandler]="read"
            [setValueHandler]="write"
            [saveHandler]="saveHandler"
            (saved)="saved()"
        >
            <div kbqInlineEditViewMode>{{ edit.displayedValue() }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class DisplayedValueHost {
    readonly value = signal('Alpha');
    readonly control = new FormControl('Alpha', { nonNullable: true });
    saveHandler: (() => Observable<unknown>) | undefined = undefined;
    readonly saved = vi.fn();

    readonly read = () => this.value();

    /** `rollback()` and `cancel()` restore through `setValue`, which only reaches this signal via the handler. */
    readonly write = (next: unknown): void => {
        const text = typeof next === 'string' ? next : '';

        this.value.set(text);
        this.control.setValue(text);
    };
}

@Component({
    selector: 'displayed-value-without-handler-host',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit #edit="kbqInlineEdit" [saveHandler]="saveHandler">
            <div kbqInlineEditViewMode>{{ edit.displayedValue() }}</div>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class DisplayedValueWithoutHandlerHost {
    readonly control = new FormControl('Alpha', { nonNullable: true });
    saveHandler: (() => Observable<unknown>) | undefined = undefined;
}

@Component({
    selector: 'view-template-host',
    imports: [ReactiveFormsModule, KbqInputModule, KbqInlineEditModule],
    template: `
        <kbq-inline-edit [getValueHandler]="read">
            <ng-template let-value kbqInlineEditViewMode>
                <span class="from-template">{{ value }}</span>
            </ng-template>
            <kbq-form-field kbqInlineEditEditMode>
                <input kbqInput [formControl]="control" />
            </kbq-form-field>
        </kbq-inline-edit>
    `
})
class ViewTemplateHost {
    readonly value = signal('Alpha');
    readonly control = new FormControl('Alpha', { nonNullable: true });

    readonly read = (): string => this.value();
}

@Component({
    selector: 'edit-host-probe',
    template: ''
})
class EditHostProbe {
    static constructions = 0;

    constructor() {
        EditHostProbe.constructions++;
    }
}

@Component({
    selector: 'edit-host-spec',
    imports: [KbqInlineEditModule, EditHostProbe],
    template: `
        <kbq-inline-edit>
            <div kbqInlineEditViewMode>View</div>
            <edit-host-probe kbqInlineEditEditMode />
        </kbq-inline-edit>
    `
})
class EditHostSpec {}
