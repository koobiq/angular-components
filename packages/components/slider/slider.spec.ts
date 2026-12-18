import { FocusMonitor } from '@angular/cdk/a11y';
import {
    DOWN_ARROW,
    END,
    ESCAPE,
    HOME,
    LEFT_ARROW,
    PAGE_DOWN,
    PAGE_UP,
    RIGHT_ARROW,
    UP_ARROW
} from '@angular/cdk/keycodes';
import { Component, signal, ViewEncapsulation } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
    FormControl,
    FormGroup,
    FormGroupDirective,
    FormsModule,
    ReactiveFormsModule,
    Validators
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import {
    dispatchKeyboardEvent,
    type ErrorStateMatcher,
    kbqErrorStateMatcherProvider,
    ShowOnControlDirtyErrorStateMatcher,
    ShowOnFormSubmitErrorStateMatcher
} from '@koobiq/components/core';
import { KbqFormField, KbqFormFieldModule } from '@koobiq/components/form-field';
import { SliderInputExample } from '../../docs-examples/components/slider/slider-input/slider-input-example';
import { KbqInputSlider } from './input-slider';
import { KbqSlider } from './slider';
import type { KbqSliderCommit, KbqSliderValue } from './slider.types';
import { kbqSliderOptionsProvider } from './slider-options';
import { sliderMove, sliderNormalize, type SliderSettings, sliderSnap } from './slider-value';

@Component({
    imports: [KbqSlider, KbqInputSlider, ReactiveFormsModule, FormsModule, KbqFormFieldModule],
    template: `
        <kbq-form-field>
            <kbq-label>Volume</kbq-label>
            <kbq-slider id="" [formControl]="control" />
            <kbq-hint>Percent</kbq-hint>
            <kbq-error>At least 40</kbq-error>
        </kbq-form-field>
        <kbq-input-slider [(ngModel)]="value" />
    `
})
class TestForms {
    readonly control = new FormControl<KbqSliderValue>(35, {
        nonNullable: true,
        validators: Validators.min(40),
        updateOn: 'blur'
    });
    value: KbqSliderValue = [20, 80];
}

@Component({
    imports: [KbqSlider, KbqInputSlider, ReactiveFormsModule, KbqFormFieldModule],
    template: `
        <form [formGroup]="form">
            <kbq-form-field>
                @if (withEditor) {
                    <kbq-input-slider formControlName="volume" [errorStateMatcher]="matcher()" />
                } @else {
                    <kbq-slider formControlName="volume" [errorStateMatcher]="matcher()" />
                }
                <kbq-error>At least 40</kbq-error>
            </kbq-form-field>
            <button type="submit">Submit</button>
        </form>
    `
})
class SliderWithErrorStateMatcher {
    withEditor = false;
    readonly matcher = signal<ErrorStateMatcher | undefined>(undefined);
    readonly form = new FormGroup({
        volume: new FormControl(35, { nonNullable: true, validators: Validators.min(40) })
    });
}

@Component({
    imports: [KbqSlider, KbqInputSlider, ReactiveFormsModule],
    template: `
        @if (withEditor) {
            <kbq-input-slider [min]="min()" [formControl]="control" (valueCommit)="commit($event)" />
        } @else {
            <kbq-slider [min]="min()" [formControl]="control" (valueCommit)="commit($event)" />
        }
    `
})
class RequiredSlider {
    withEditor = false;
    readonly min = signal(0);
    readonly control = new FormControl<KbqSliderValue | null>(null, Validators.required);
    readonly commit = vi.fn();
}

@Component({
    imports: [KbqSlider, KbqInputSlider, ReactiveFormsModule],
    template: `
        @if (withEditor) {
            <kbq-input-slider range min="20" [max]="max()" [formControl]="control" (valueCommit)="commit($event)" />
        } @else {
            <kbq-slider range min="20" [max]="max()" [formControl]="control" (valueCommit)="commit($event)" />
        }
    `
})
class RequiredRangeSlider {
    withEditor = false;
    readonly max = signal(80);
    readonly control = new FormControl<[number, number] | null>(null, Validators.required);
    readonly commit = vi.fn();
}

@Component({
    imports: [KbqSlider],
    template: '<kbq-slider showTooltip [value]="35" />',
    encapsulation: ViewEncapsulation.ShadowDom
})
class SliderInShadowDom {}

describe('KbqSlider', () => {
    describe('slider values', () => {
        const settings: SliderSettings = { min: 0, max: 100, step: 1, minDistance: 0, marks: [] };

        it.each([
            [0.1 + 0.2, 0, 1, 0.1, 0.3],
            [0.35, 0.05, 1, 0.1, 0.35],
            [3e-7, 0, 1e-6, 1e-7, 3e-7],
            [10, 0, 10, 3, 9],
            [-999999999.71, -1000000000, -999999999, 0.02, -999999999.7],
            [1000000.19, 0, 1000000.19, 0.01, 1000000.19],
            [1000000.189, 0, 1000000.189, 0.01, 1000000.18],
            [1000000.1, 1000000, 1000000.1, 0.01, 1000000.1],
            [1000000000.01, 1000000000, 1000000000.01, 0.01, 1000000000.01],
            [-200, -100, 100, 1, -100],
            [NaN, 0, 100, 1, 0],
            [50, 10, 0, 1, 10]
        ])('snaps %s on the min-anchored grid', (value, min, max, step, expected) => {
            expect(sliderSnap(value, { ...settings, min, max, step })).toBe(expected);
        });

        it('uses marks only when step is null', () => {
            const marks = [{ value: 10 }, { value: 80 }, { value: 80 }, { value: NaN }, { value: 200 }];

            expect(sliderSnap(45, { ...settings, marks, step: null })).toBe(80);
            expect(sliderSnap(45, { ...settings, marks })).toBe(45);
            expect(sliderSnap(80, { ...settings, step: null })).toBe(0);
        });

        it('keeps an exact fractional minimum distance between discrete marks across zero', () => {
            const scale = {
                ...settings,
                min: -1,
                max: 1,
                step: null,
                marks: [-1, 0.1, 0.2, 1].map((value) => ({ value })),
                minDistance: 1.1
            };

            expect(sliderNormalize([-1, 0.1], scale)).toEqual([-1, 0.1]);
            expect(sliderMove([-1, 0.2], 1, 0.1, scale, 'none').value).toEqual([-1, 0.1]);
        });

        it('normalizes unordered external ranges and impossible gaps', () => {
            expect(sliderNormalize([90, 20], settings)).toEqual([20, 90]);
            expect(sliderNormalize([90, 20], { ...settings, minDistance: 200 })).toEqual([0, 100]);
            expect(sliderNormalize([40, 50], { ...settings, step: 30, minDistance: 31 })).toEqual([30, 90]);
        });

        it.each([
            ['none', 0, 90, [50, 60], 0],
            ['none', 1, 10, [20, 30], 1],
            ['push', 0, 90, [90, 100], 0],
            ['push', 1, 0, [0, 10], 1],
            ['swap', 0, 90, [60, 90], 1],
            ['swap', 1, 0, [0, 20], 0]
        ] as const)('resolves %s collisions', (collision, index, value, expected, active) => {
            expect(sliderMove([20, 60], index, value, { ...settings, minDistance: 10 }, collision)).toEqual({
                value: expected,
                index: active
            });
        });

        it('maintains the gap and an idempotent selection when swapping near a bound', () => {
            const config = { ...settings, minDistance: 30 };
            const result = sliderMove([20, 80], 0, 90, config, 'swap');

            expect(result).toEqual({ value: [70, 100], index: 1 });
            expect(sliderNormalize(result.value, config)).toEqual(result.value);
        });

        it('keeps push values and gap on a fractional grid', () => {
            const config = { ...settings, min: 0.05, max: 1, step: 0.1, minDistance: 0.25 };

            expect(sliderMove([0.15, 0.45], 0, 0.85, config, 'push').value).toEqual([0.65, 0.95]);
        });
    });

    describe('kbqSliderOptionsProvider', () => {
        it('applies partial defaults and gives explicit slider inputs precedence', () => {
            TestBed.configureTestingModule({
                providers: [
                    kbqSliderOptionsProvider({
                        step: null,
                        marks: [{ value: 10 }, { value: 50 }],
                        thumbAlignment: 'center',
                        showTooltip: true
                    })
                ]
            });
            const fixture = TestBed.createComponent(KbqSlider);
            const slider = fixture.componentInstance;

            fixture.detectChanges();
            expect(slider.max()).toBe(100);
            expect(slider.step()).toBeNull();
            expect(slider.value()).toBe(10);
            expect(slider.thumbAlignment()).toBe('center');
            expect(slider.showTooltip()).toBe(true);

            fixture.componentRef.setInput('step', '2');
            fixture.componentRef.setInput('showTooltip', false);
            fixture.detectChanges();
            expect(slider.step()).toBe(2);
            expect(slider.value()).toBe(0);
            expect(slider.showTooltip()).toBe(false);
        });

        it('inherits application defaults and scopes overrides to the input slider subtree', async () => {
            @Component({
                imports: [KbqInputSlider],
                template: `
                    <kbq-input-slider [value]="20" />
                `,
                providers: [kbqSliderOptionsProvider({ unit: 'kg', showStepper: false })]
            })
            class LocalSliderOptions {}

            TestBed.configureTestingModule({
                providers: [kbqSliderOptionsProvider({ step: 5, vertical: true, unit: 'g' })]
            });
            const local = TestBed.createComponent(LocalSliderOptions);
            const sibling = TestBed.createComponent(KbqInputSlider);

            await local.whenStable();
            const inputSlider = local.debugElement.query(By.directive(KbqInputSlider)).injector.get(KbqInputSlider);
            const track = local.debugElement.query(By.directive(KbqSlider)).injector.get(KbqSlider);

            expect(inputSlider.step()).toBe(5);
            expect(track.step()).toBe(5);
            expect(track.vertical()).toBe(false);
            expect(local.nativeElement.querySelector('[kbqSuffix]').textContent.trim()).toBe('kg');
            expect(local.nativeElement.querySelector('kbq-stepper')).toBeNull();
            expect(local.nativeElement.querySelector('input[type=range]').getAttribute('aria-valuetext')).toBe('20 kg');
            expect(sibling.componentInstance.unit()).toBe('g');
            expect(sibling.componentInstance.showStepper()).toBe(true);
            expect(TestBed.createComponent(KbqSlider).componentInstance.vertical()).toBe(true);
        });

        it.each([
            { selector: '#provided-step', bigStep: 15 },
            { selector: '#explicit-step', bigStep: 20 }
        ])('moves by $bigStep value units in both the editor and the thumb', async ({ selector, bigStep }) => {
            @Component({
                imports: [KbqInputSlider],
                template: `
                    <kbq-input-slider id="provided-step" />
                    <kbq-input-slider id="explicit-step" bigStep="20" />
                `
            })
            class InputSlidersWithBigStep {}

            TestBed.configureTestingModule({
                providers: [kbqSliderOptionsProvider({ step: 5, bigStep: 15 })]
            });
            const fixture = TestBed.createComponent(InputSlidersWithBigStep);

            await fixture.whenStable();
            const host = fixture.debugElement.query(By.css(selector));
            const slider = host.injector.get(KbqInputSlider);
            const editor: HTMLInputElement = host.nativeElement.querySelector('input.kbq-input');
            const thumb: HTMLInputElement = host.nativeElement.querySelector('input[type=range]');

            const stepUp = (input: HTMLInputElement) => {
                input.focus();
                input.dispatchEvent(new KeyboardEvent('keydown', { keyCode: UP_ARROW, shiftKey: true, bubbles: true }));
                dispatchKeyboardEvent(input, 'keyup', UP_ARROW);
            };

            stepUp(editor);
            await fixture.whenStable();
            expect(slider.value()).toBe(bigStep);
            stepUp(thumb);
            await fixture.whenStable();
            expect(editor.value).toBe(String(2 * bigStep));
            expect(thumb.value).toBe(String(2 * bigStep));
        });

        it.each(['input.kbq-input', 'input[type=range]'])(
            'snaps big steps to the nearest mark and ordinary steps to the adjacent mark from %s',
            async (selector) => {
                const fixture = TestBed.createComponent(KbqInputSlider);

                fixture.componentRef.setInput('step', null);
                fixture.componentRef.setInput('bigStep', 1);
                fixture.componentRef.setInput(
                    'marks',
                    [0, 0.2, 0.5, 1.1, 1.5, 3].map((value) => ({ value }))
                );
                await fixture.whenStable();
                const input: HTMLInputElement = fixture.nativeElement.querySelector(selector);

                input.focus();
                dispatchKeyboardEvent(input, 'keydown', UP_ARROW);
                dispatchKeyboardEvent(input, 'keyup', UP_ARROW);
                await fixture.whenStable();
                expect(fixture.componentInstance.value()).toBe(0.2);

                input.dispatchEvent(new KeyboardEvent('keydown', { keyCode: UP_ARROW, shiftKey: true, bubbles: true }));
                dispatchKeyboardEvent(input, 'keyup', UP_ARROW);
                await fixture.whenStable();
                expect(fixture.componentInstance.value()).toBe(1.1);
            }
        );

        it.each([
            { selector: 'input.kbq-input', key: UP_ARROW, shiftKey: true },
            { selector: 'input[type=range]', key: PAGE_UP, shiftKey: false }
        ])(
            'uses the ordinary step to derive the default big step from $selector',
            async ({ selector, key, shiftKey }) => {
                const fixture = TestBed.createComponent(KbqInputSlider);

                fixture.componentRef.setInput('max', 100_000_000);
                fixture.componentRef.setInput('step', 1_000_000);
                fixture.componentRef.setInput('value', 50_000_000);
                await fixture.whenStable();
                const input: HTMLInputElement = fixture.nativeElement.querySelector(selector);

                input.focus();
                input.dispatchEvent(new KeyboardEvent('keydown', { keyCode: key, shiftKey, bubbles: true }));
                dispatchKeyboardEvent(input, 'keyup', key);
                await fixture.whenStable();
                expect(fixture.componentInstance.value()).toBe(60_000_000);
            }
        );

        it('moves ten marks with the default big step on a discrete scale', async () => {
            const fixture = TestBed.createComponent(KbqInputSlider);

            fixture.componentRef.setInput('max', 1000);
            fixture.componentRef.setInput('step', null);
            fixture.componentRef.setInput(
                'marks',
                Array.from({ length: 13 }, (_, index) => ({ value: index ** 2 }))
            );
            await fixture.whenStable();

            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');
            const thumb: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');

            editor.focus();
            editor.dispatchEvent(new KeyboardEvent('keydown', { keyCode: UP_ARROW, shiftKey: true, bubbles: true }));
            await fixture.whenStable();
            expect(fixture.componentInstance.value()).toBe(100);

            thumb.focus();
            dispatchKeyboardEvent(thumb, 'keydown', PAGE_DOWN);
            dispatchKeyboardEvent(thumb, 'keyup', PAGE_DOWN);
            expect(fixture.componentInstance.value()).toBe(0);
        });

        it('uses input slider bindings for both the editor and the thumb', async () => {
            TestBed.configureTestingModule({
                providers: [kbqSliderOptionsProvider({ step: 5, unit: 'kg', showStepper: true })]
            });
            const fixture = TestBed.createComponent(KbqInputSlider);

            fixture.componentRef.setInput('step', 2);
            fixture.componentRef.setInput('value', 6);
            fixture.componentRef.setInput('unit', 'g');
            fixture.componentRef.setInput('showStepper', false);
            await fixture.whenStable();

            const thumb: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');
            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');

            expect(editor.value).toBe('6');
            expect(thumb.value).toBe('6');
            expect(thumb.step).toBe('2');
            expect(thumb.getAttribute('aria-valuetext')).toBe('6 g');
            expect(fixture.nativeElement.querySelector('kbq-stepper')).toBeNull();
        });
    });

    describe('slider behavior', () => {
        let fixture: ComponentFixture<KbqSlider>;

        beforeEach(() => {
            fixture = TestBed.createComponent(KbqSlider);
            fixture.componentRef.setInput('aria-label', 'Volume');
            fixture.detectChanges();
        });

        it('emits one commit after a repeated keyboard interaction', () => {
            type SingleCommit = Parameters<KbqSlider<25>['valueCommit']['emit']>[0];

            type RangeCommit = Parameters<KbqInputSlider<readonly [10, 90]>['valueCommit']['emit']>[0];

            expectTypeOf<SingleCommit['value']>().toEqualTypeOf<number>();
            expectTypeOf<RangeCommit['value']>().toEqualTypeOf<[number, number]>();
            expectTypeOf<KbqSliderCommit['value']>().toEqualTypeOf<number | [number, number]>();

            const commits = vi.fn();

            fixture.componentInstance.valueCommit.subscribe(commits);
            const input = fixture.nativeElement.querySelector('input');

            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            fixture.detectChanges();
            expect(fixture.componentInstance.value()).toBe(2);
            expect(commits).not.toHaveBeenCalled();
            dispatchKeyboardEvent(input, 'keyup', RIGHT_ARROW);
            expect(commits).toHaveBeenCalledExactlyOnceWith({ value: 2, source: 'keyboard' });
        });

        it.each([
            { step: 1, marks: [{ value: 12, label: 'Updated label' }] },
            { step: null, marks: [{ value: 12, label: 'Updated label' }, { value: 10 }, { value: 11 }, { value: 11 }] }
        ])('keeps keyboard navigation active when marks are replaced with step $step', ({ step, marks }) => {
            fixture.componentRef.setInput('step', step);
            fixture.componentRef.setInput('marks', [{ value: 10 }, { value: 11 }, { value: 12 }]);
            fixture.componentRef.setInput('value', 10);
            fixture.detectChanges();
            const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');
            const commits = vi.fn();

            fixture.componentInstance.valueCommit.subscribe(commits);
            input.focus();
            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            expect(fixture.componentInstance.value()).toBe(11);

            fixture.componentRef.setInput('marks', marks);
            fixture.detectChanges();
            expect(fixture.componentInstance.value()).toBe(11);
            expect(fixture.nativeElement.textContent).toContain('Updated label');

            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            expect(commits).not.toHaveBeenCalled();
            dispatchKeyboardEvent(input, 'keyup', RIGHT_ARROW);
            expect(fixture.componentInstance.value()).toBe(12);
            expect(commits).toHaveBeenCalledExactlyOnceWith({ value: 12, source: 'keyboard' });
        });

        it.each([
            { input: 'fill', value: 'end' },
            { input: 'fillOrigin', value: 50 }
        ])('keeps an active change when $input changes', ({ input: inputName, value }) => {
            const commits = vi.fn();

            fixture.componentRef.setInput('value', 49);
            fixture.detectChanges();
            const thumb: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');

            fixture.componentInstance.valueCommit.subscribe(commits);
            dispatchKeyboardEvent(thumb, 'keydown', RIGHT_ARROW);
            fixture.componentRef.setInput(inputName, value);
            fixture.detectChanges();
            dispatchKeyboardEvent(thumb, 'keyup', RIGHT_ARROW);

            expect(fixture.componentInstance.value()).toBe(50);
            expect(commits).toHaveBeenCalledExactlyOnceWith({ value: 50, source: 'keyboard' });
        });

        it('keeps the drag-cursor overlay out of a touch drag', () => {
            fixture.componentRef.setInput('value', 30);
            fixture.detectChanges();
            const surface: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__surface');
            const rail: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__rail');

            vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 10));
            surface.setPointerCapture = vi.fn();
            surface.hasPointerCapture = () => true;
            surface.releasePointerCapture = vi.fn();
            surface.dispatchEvent(
                new PointerEvent('pointerdown', {
                    bubbles: true,
                    isPrimary: true,
                    pointerId: 1,
                    pointerType: 'touch',
                    clientX: 40
                })
            );
            expect(fixture.componentInstance.value()).toBe(40);
            fixture.detectChanges();
            expect(fixture.nativeElement.classList.contains('kbq-slider_dragging')).toBe(true);
            expect(document.querySelectorAll('.kbq-slider__drag-cursor')).toHaveLength(0);

            surface.dispatchEvent(
                new PointerEvent('pointermove', {
                    bubbles: true,
                    pointerId: 1,
                    pointerType: 'touch',
                    buttons: 1,
                    clientX: 70
                })
            );
            expect(fixture.componentInstance.value()).toBe(70);
            fixture.detectChanges();
            expect(document.querySelectorAll('.kbq-slider__drag-cursor')).toHaveLength(0);

            surface.dispatchEvent(
                new PointerEvent('pointerup', {
                    bubbles: true,
                    pointerId: 1,
                    pointerType: 'touch',
                    clientX: 70
                })
            );
            fixture.detectChanges();
            expect(fixture.nativeElement.classList.contains('kbq-slider_dragging')).toBe(false);
            expect(document.querySelectorAll('.kbq-slider__drag-cursor')).toHaveLength(0);
        });

        it('keeps dragging when marks are replaced with the same discrete stops', () => {
            fixture.componentRef.setInput('step', null);
            fixture.componentRef.setInput('marks', [{ value: 10 }, { value: 40 }, { value: 70 }]);
            fixture.componentRef.setInput('value', 10);
            fixture.detectChanges();
            const surface: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__surface');
            const rail: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__rail');
            const commits = vi.fn();

            fixture.componentInstance.valueCommit.subscribe(commits);
            vi.spyOn(rail, 'getBoundingClientRect').mockImplementation(() =>
                rail.isConnected ? new DOMRect(0, 0, 100, 10) : new DOMRect()
            );
            surface.setPointerCapture = vi.fn();
            surface.hasPointerCapture = () => true;
            surface.releasePointerCapture = vi.fn();
            surface.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, clientX: 40, isPrimary: true }));
            expect(fixture.componentInstance.value()).toBe(40);

            fixture.componentRef.setInput('marks', [{ value: 10 }, { value: 40 }, { value: 70 }]);
            fixture.detectChanges();
            expect(surface.releasePointerCapture).not.toHaveBeenCalled();

            surface.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 70, isPrimary: true }));
            surface.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 70, isPrimary: true }));
            expect(surface.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(1);
            expect(fixture.componentInstance.value()).toBe(70);
            expect(commits).toHaveBeenCalledExactlyOnceWith({ value: 70, source: 'pointer' });
        });

        it('positions non-linear thumbs and moves the one closest to the pointer on the rail', () => {
            fixture.componentRef.setInput('value', [0, 64]);
            fixture.componentRef.setInput('scale', {
                toPosition: (value: number) => Math.sqrt(value / 100),
                toValue: (position: number) => position ** 2 * 100
            });
            fixture.detectChanges();
            const surface: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__surface');
            const rail: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__rail');
            const upper = rail.querySelectorAll<HTMLElement>('.kbq-slider__thumb')[1];
            const commits = vi.fn();

            fixture.componentInstance.valueCommit.subscribe(commits);
            vi.spyOn(rail, 'getBoundingClientRect').mockImplementation(() =>
                rail.isConnected ? new DOMRect(20, 0, 200, 10) : new DOMRect()
            );
            surface.setPointerCapture = vi.fn();
            surface.hasPointerCapture = () => false;

            expect(upper.style.getPropertyValue('--kbq-slider-position')).toBe('80%');

            // Halfway along this scale is 25. It is visually closer to the upper thumb.
            const pointer = { pointerId: 1, clientX: 120, isPrimary: true };

            surface.dispatchEvent(new PointerEvent('pointerdown', pointer));
            surface.dispatchEvent(new PointerEvent('pointerup', pointer));
            fixture.detectChanges();

            expect(upper.style.getPropertyValue('--kbq-slider-position')).toBe('50%');
            expect(commits).toHaveBeenCalledExactlyOnceWith({ value: [0, 25], source: 'pointer' });
        });

        it('cancels a keyboard gesture when the discrete stops change', () => {
            fixture.componentRef.setInput('step', null);
            fixture.componentRef.setInput('marks', [{ value: 10 }, { value: 20 }, { value: 30 }]);
            fixture.componentRef.setInput('value', 10);
            fixture.detectChanges();
            const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');
            const commits = vi.fn();

            fixture.componentInstance.valueCommit.subscribe(commits);
            input.focus();
            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            expect(fixture.componentInstance.value()).toBe(20);

            fixture.componentRef.setInput('marks', [{ value: 10 }, { value: 25 }, { value: 30 }]);
            fixture.detectChanges();
            dispatchKeyboardEvent(input, 'keyup', RIGHT_ARROW);
            expect(fixture.componentInstance.value()).toBe(10);
            expect(commits).not.toHaveBeenCalled();
        });

        it('rolls back keyboard edits on Escape and ignores repeats until the key is released', () => {
            const commits = vi.fn();

            fixture.componentInstance.valueCommit.subscribe(commits);
            const input = fixture.nativeElement.querySelector('input');

            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            dispatchKeyboardEvent(input, 'keydown', ESCAPE);
            input.dispatchEvent(new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, repeat: true, bubbles: true }));
            dispatchKeyboardEvent(input, 'keyup', RIGHT_ARROW);
            expect(fixture.componentInstance.value()).toBe(0);
            expect(commits).not.toHaveBeenCalled();

            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            dispatchKeyboardEvent(input, 'keyup', RIGHT_ARROW);
            expect(commits).toHaveBeenCalledExactlyOnceWith({ value: 1, source: 'keyboard' });
        });

        it('reports neighbour bounds, separate labels and stable thumb nodes', () => {
            fixture.componentRef.setInput('value', [20, 60]);
            fixture.componentRef.setInput('minDistance', 10);
            fixture.componentRef.setInput('thumbAriaLabels', ['Minimum price', 'Maximum price']);
            fixture.detectChanges();
            const inputs: HTMLInputElement[] = [...fixture.nativeElement.querySelectorAll('input[type=range]')];

            expect(inputs.map((input) => [input.min, input.max, input.getAttribute('aria-label')])).toEqual([
                ['0', '50', 'Minimum price'],
                ['30', '100', 'Maximum price']
            ]);
            dispatchKeyboardEvent(inputs[0], 'keydown', END);
            fixture.detectChanges();
            expect(fixture.componentInstance.value()).toEqual([50, 60]);
            expect(fixture.nativeElement.querySelector('input')).toBe(inputs[0]);
        });

        it('swaps a range across its minimum gap with one arrow step in either direction', () => {
            const focusVia = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');

            fixture.componentRef.setInput('value', [25, 35]);
            fixture.componentRef.setInput('thumbCollisionBehavior', 'swap');
            fixture.componentRef.setInput('minDistance', 10);
            fixture.detectChanges();
            const [lower, upper] = fixture.nativeElement.querySelectorAll('input[type=range]');

            lower.focus();
            dispatchKeyboardEvent(lower, 'keydown', RIGHT_ARROW);
            expect(fixture.componentInstance.value()).toEqual([35, 45]);
            expect(document.activeElement).toBe(upper);
            expect(focusVia).toHaveBeenCalledWith(expect.objectContaining({ nativeElement: upper }), 'keyboard', {
                preventScroll: true
            });
            dispatchKeyboardEvent(upper, 'keydown', LEFT_ARROW);
            expect(fixture.componentInstance.value()).toEqual([25, 35]);
            expect(document.activeElement).toBe(lower);
        });

        it.each([
            { bigStep: 1, expected: [20, 30] },
            { bigStep: 10, expected: [30, 40] },
            { bigStep: 11, expected: [30, 40] }
        ])('uses the snapped target for a big step of $bigStep at a swap gap', ({ bigStep, expected }) => {
            fixture.componentRef.setInput('value', [20, 30]);
            fixture.componentRef.setInput('step', 5);
            fixture.componentRef.setInput('bigStep', bigStep);
            fixture.componentRef.setInput('thumbCollisionBehavior', 'swap');
            fixture.componentRef.setInput('minDistance', 10);
            fixture.detectChanges();
            const thumb: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');

            thumb.dispatchEvent(new KeyboardEvent('keydown', { keyCode: RIGHT_ARROW, shiftKey: true, bubbles: true }));

            expect(fixture.componentInstance.value()).toEqual(expected);
        });

        it('uses a numeric step supplied as a text attribute', () => {
            fixture.componentRef.setInput('step', '5');
            fixture.detectChanges();
            dispatchKeyboardEvent(fixture.nativeElement.querySelector('input'), 'keydown', RIGHT_ARROW);
            expect(fixture.componentInstance.value()).toBe(5);
        });

        it.each([
            { vertical: false, reversed: true, afterRight: 49, afterUp: 51 },
            { vertical: true, reversed: false, afterRight: 51, afterUp: 51 },
            { vertical: true, reversed: true, afterRight: 49, afterUp: 49 }
        ])(
            'moves with the arrow keys when vertical is $vertical and reversed is $reversed',
            ({ vertical, reversed, afterRight, afterUp }) => {
                fixture.componentRef.setInput('value', 50);
                fixture.componentRef.setInput('vertical', vertical);
                fixture.componentRef.setInput('reversed', reversed);
                fixture.detectChanges();
                const thumb: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');

                thumb.focus();

                for (const [key, value] of [
                    [RIGHT_ARROW, afterRight],
                    [LEFT_ARROW, 50],
                    [UP_ARROW, afterUp],
                    [DOWN_ARROW, 50]
                ] as const) {
                    dispatchKeyboardEvent(thumb, 'keydown', key);
                    dispatchKeyboardEvent(thumb, 'keyup', key);
                    expect(fixture.componentInstance.value()).toBe(value);
                }
            }
        );

        it('uses a fractional bigStep for Page Up and Page Down', () => {
            @Component({
                imports: [KbqSlider],
                template: `
                    <kbq-slider step="0.5" bigStep="2.5" />
                `
            })
            class SliderWithBigStep {}

            const host = TestBed.createComponent(SliderWithBigStep);

            host.detectChanges();
            const slider = host.debugElement.query(By.directive(KbqSlider)).injector.get(KbqSlider);
            const input = host.nativeElement.querySelector('input');

            dispatchKeyboardEvent(input, 'keydown', PAGE_UP);
            expect(slider.value()).toBe(2.5);
            dispatchKeyboardEvent(input, 'keyup', PAGE_UP);
            dispatchKeyboardEvent(input, 'keydown', PAGE_DOWN);
            expect(slider.value()).toBe(0);
        });

        it('ignores a mark click if the selected range thumb cannot reach the exact stop', () => {
            fixture.componentRef.setInput('value', [10, 90]);
            fixture.componentRef.setInput('step', 10);
            fixture.componentRef.setInput('minDistance', 60);
            fixture.componentRef.setInput('marks', [{ value: 40, label: '40' }]);
            fixture.detectChanges();
            const label: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__mark-label');
            const commit = vi.fn();

            fixture.componentInstance.valueCommit.subscribe(commit);
            label.click();
            expect(fixture.componentInstance.value()).toEqual([10, 90]);
            expect(commit).not.toHaveBeenCalled();

            fixture.componentRef.setInput('thumbCollisionBehavior', 'push');
            fixture.detectChanges();
            label.click();
            expect(fixture.componentInstance.value()).toEqual([40, 100]);
            expect(commit).toHaveBeenCalledExactlyOnceWith({ value: [40, 100], source: 'pointer' });
        });

        it('skips mark animation when reduced motion is enabled after the slider renders', () => {
            fixture.componentRef.setInput('marks', [
                { value: 25, label: '25' },
                { value: 50, label: '50' }
            ]);
            fixture.detectChanges();
            const rail: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__rail');
            const thumb: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__thumb');
            const [first, second] = rail.querySelectorAll<HTMLElement>('.kbq-slider__mark-label');
            const measureThumb = vi.spyOn(thumb, 'getBoundingClientRect');

            rail.animate = vi.fn();
            first.click();
            fixture.detectChanges();
            expect(measureThumb).toHaveBeenCalled();
            measureThumb.mockClear();

            vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)' }));

            try {
                second.click();
                fixture.detectChanges();
                expect(fixture.componentInstance.value()).toBe(50);
                expect(measureThumb).not.toHaveBeenCalled();
            } finally {
                vi.unstubAllGlobals();
            }
        });

        it('uses Home/End and navigates a discrete mark set', () => {
            fixture.componentRef.setInput('step', null);
            fixture.componentRef.setInput('marks', [{ value: 0 }, { value: 15 }, { value: 70 }]);
            fixture.detectChanges();
            const input = fixture.nativeElement.querySelector('input');

            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            expect(fixture.componentInstance.value()).toBe(15);
            dispatchKeyboardEvent(input, 'keydown', END);
            expect(fixture.componentInstance.value()).toBe(70);
            dispatchKeyboardEvent(input, 'keydown', HOME);
            expect(fixture.componentInstance.value()).toBe(0);
        });

        it.each([
            { fill: 'start', value: 50, filled: ['20'] },
            { fill: 'end', value: 50, filled: ['80'] },
            { fill: 'start', value: [30, 70], filled: ['50'] },
            { fill: 'outside', value: [30, 70], filled: ['20', '80'] },
            { fill: 'origin', value: 75, filled: ['50'] },
            { fill: 'none', value: 50, filled: [] }
        ])('marks only the ticks inside the $fill fill for $value', ({ fill, value, filled }) => {
            fixture.componentRef.setInput(
                'marks',
                [20, 50, 80].map((value) => ({ value }))
            );
            fixture.componentRef.setInput('fill', fill);
            fixture.componentRef.setInput('fillOrigin', 25);
            fixture.componentRef.setInput('value', value);
            fixture.detectChanges();

            const ticks: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.kbq-slider__tick_filled');

            expect(Array.from(ticks, (tick) => tick.parentElement?.dataset['markValue'])).toEqual(filled);
        });

        it('coerces a static fillOrigin attribute to a number', () => {
            @Component({
                imports: [KbqSlider],
                template: `
                    <kbq-slider fill="origin" fillOrigin="50" [value]="70" />
                `
            })
            class SliderWithStaticFillOrigin {}

            const host = TestBed.createComponent(SliderWithStaticFillOrigin);

            host.detectChanges();
            const slider = host.debugElement.query(By.directive(KbqSlider)).injector.get(KbqSlider);

            expect(slider.fillOrigin()).toBe(50);
        });

        it('keeps read-only thumbs focusable and ignores native input events', () => {
            fixture.componentRef.setInput('readonly', true);
            fixture.detectChanges();
            const input = fixture.nativeElement.querySelector('input');

            input.focus();
            input.value = '50';
            input.dispatchEvent(new Event('input', { bubbles: true }));
            dispatchKeyboardEvent(input, 'keydown', END);
            expect(input.disabled).toBe(false);
            expect(input.value).toBe('0');
            expect(fixture.componentInstance.value()).toBe(0);
        });

        it('opens the enabled tooltip on keyboard focus and dismisses it with Escape', async () => {
            fixture.componentRef.setInput('showTooltip', true);
            fixture.detectChanges();
            const input = fixture.nativeElement.querySelector('input');

            TestBed.inject(FocusMonitor).focusVia(input, 'keyboard');
            await fixture.whenStable();
            expect(document.querySelector('.kbq-slider__tooltip')).not.toBeNull();
            dispatchKeyboardEvent(input, 'keydown', ESCAPE);
            await fixture.whenStable();
            await vi.waitFor(() => expect(document.querySelector('.kbq-slider__tooltip')).toBeNull());
        });

        it('opens the enabled tooltip on keyboard focus inside Shadow DOM', async () => {
            const shadowFixture = TestBed.createComponent(SliderInShadowDom);

            await shadowFixture.whenStable();
            const host: HTMLElement = shadowFixture.nativeElement;
            const thumb = host.shadowRoot!.querySelector('input')!;

            TestBed.inject(FocusMonitor).focusVia(thumb, 'keyboard');
            await shadowFixture.whenStable();

            expect(document.activeElement).toBe(host);
            expect(host.shadowRoot!.activeElement).toBe(thumb);
            expect(document.querySelector('.kbq-slider__tooltip')?.textContent?.trim()).toBe('35');
        });

        it.each([0, 1])('keeps the tooltip on thumb %i when hovering again after release', async (index) => {
            fixture.componentRef.setInput('showTooltip', true);
            fixture.componentRef.setInput('value', [25, 75]);
            fixture.detectChanges();

            const host: HTMLElement = fixture.nativeElement;
            const surface = host.querySelector<HTMLElement>('.kbq-slider__surface')!;
            const [lowerThumb, upperThumb] = host.querySelectorAll<HTMLElement>('.kbq-slider__thumb');

            surface.setPointerCapture = vi.fn();
            surface.hasPointerCapture = vi.fn().mockReturnValue(false);

            vi.useFakeTimers();

            try {
                lowerThumb.dispatchEvent(
                    new PointerEvent('pointerdown', {
                        bubbles: true,
                        isPrimary: true,
                        pointerId: 1,
                        pointerType: 'mouse'
                    })
                );
                surface.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }));
                fixture.detectChanges();
                expect(document.querySelector('.kbq-slider__tooltip')?.textContent?.trim()).toBe('25');

                await vi.advanceTimersByTimeAsync(300);
                lowerThumb.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
                const hovered = index === 0 ? lowerThumb : upperThumb;

                hovered.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
                await vi.advanceTimersByTimeAsync(400);
                fixture.detectChanges();

                expect(document.querySelector('.kbq-slider__tooltip')?.textContent?.trim()).toBe(
                    index === 0 ? '25' : '75'
                );
            } finally {
                vi.useRealTimers();
            }
        });

        it('shows the enabled tooltip on a read-only thumb touched without changing its value', async () => {
            fixture.componentRef.setInput('readonly', true);
            fixture.componentRef.setInput('showTooltip', true);
            fixture.componentRef.setInput('value', 35);
            fixture.detectChanges();
            const thumb: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__thumb');

            thumb.dispatchEvent(
                new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, pointerType: 'touch' })
            );
            await fixture.whenStable();

            expect(document.querySelector('.kbq-slider__tooltip')?.textContent?.trim()).toBe('35');
            expect(fixture.componentInstance.value()).toBe(35);
            expect(fixture.nativeElement.classList.contains('kbq-slider_dragging')).toBe(false);
        });

        it('keeps the tooltip hidden by default on keyboard focus and navigation', async () => {
            fixture.detectChanges();
            const input = fixture.nativeElement.querySelector('input');

            TestBed.inject(FocusMonitor).focusVia(input, 'keyboard');
            dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            await fixture.whenStable();

            expect(fixture.componentInstance.value()).toBe(1);
            expect(document.querySelector('.kbq-slider__tooltip')).toBeNull();
        });

        it.each([
            { start: 3, proposed: 4, expected: 70 },
            { start: 3, proposed: 100, expected: 70 },
            { start: 70, proposed: 0, expected: 3 }
        ])(
            'uses the adjacent mark when a native action moves from $start toward $proposed',
            ({ start, proposed, expected }) => {
                fixture.componentRef.setInput('step', null);
                fixture.componentRef.setInput(
                    'marks',
                    [0, 3, 70, 100].map((value) => ({ value }))
                );
                fixture.componentRef.setInput('value', start);
                fixture.detectChanges();
                const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

                input.value = String(proposed);
                input.dispatchEvent(new Event('input'));
                expect(fixture.componentInstance.value()).toBe(expected);
                expect(input.valueAsNumber).toBe(expected);
            }
        );

        it('swaps thumbs for native increment and decrement actions across the minimum distance', () => {
            fixture.componentRef.setInput('value', [40, 50]);
            fixture.componentRef.setInput('minDistance', 10);
            fixture.componentRef.setInput('thumbCollisionBehavior', 'swap');
            fixture.detectChanges();
            const [lower, upper]: HTMLInputElement[] = Array.from(fixture.nativeElement.querySelectorAll('input'));

            lower.value = '41';
            lower.dispatchEvent(new Event('input'));
            fixture.detectChanges();
            expect(fixture.componentInstance.value()).toEqual([50, 60]);
            expect(document.activeElement).toBe(upper);
            upper.value = '59';
            upper.dispatchEvent(new Event('input'));
            expect(fixture.componentInstance.value()).toEqual([40, 50]);
            expect(document.activeElement).toBe(lower);
        });

        it('uses the disabled input until the form supplies its own state', () => {
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();
            expect(fixture.componentInstance.disabled()).toBe(true);
            fixture.componentInstance.setDisabledState(false);
            expect(fixture.componentInstance.disabled()).toBe(false);
            fixture.componentInstance.setDisabledState(true);
            expect(fixture.componentInstance.disabled()).toBe(true);
        });

        it('normalizes display without committing a programmatic form write', () => {
            const commits = vi.fn();

            fixture.componentInstance.valueCommit.subscribe(commits);
            const changes = vi.fn();

            fixture.componentInstance.valueChange.subscribe(changes);
            fixture.componentInstance.writeValue(200);
            expect(changes).not.toHaveBeenCalled();
            fixture.detectChanges();
            expect(fixture.nativeElement.querySelector('input').value).toBe('100');
            expect(commits).not.toHaveBeenCalled();
        });

        it('has no accessibility violations for single, range and read-only states', async () => {
            await expect(fixture.nativeElement).toHaveNoViolations();
            fixture.componentRef.setInput('value', [20, 80]);
            fixture.componentRef.setInput('readonly', true);
            fixture.detectChanges();
            await expect(fixture.nativeElement).toHaveNoViolations();
        });
    });

    describe('slider and number input example', () => {
        it('normalizes the last keystroke on blur and keeps both controls in sync', async () => {
            const fixture = TestBed.createComponent(SliderInputExample);

            await fixture.whenStable();
            const root: HTMLElement = fixture.nativeElement.querySelector('.example-volume');
            const editor = root.querySelector<HTMLInputElement>('input.kbq-input')!;
            const thumb = root.querySelector<HTMLInputElement>('input[type=range]')!;

            for (const [draft, expected] of [
                ['83', '83'],
                ['150', '100'],
                ['190', '100'],
                ['', '100']
            ]) {
                editor.focus();
                editor.value = draft;
                editor.dispatchEvent(new Event('input', { bubbles: true }));
                editor.blur();
                await new Promise((resolve) => setTimeout(resolve));
                await fixture.whenStable();
                expect(editor.value).toBe(expected);
                expect(thumb.value).toBe(expected);
            }

            thumb.focus();
            dispatchKeyboardEvent(thumb, 'keydown', LEFT_ARROW);
            dispatchKeyboardEvent(thumb, 'keyup', LEFT_ARROW);
            await fixture.whenStable();
            expect(thumb.value).toBe('99');
            expect(editor.value).toBe('99');
        });
    });

    describe('forms', () => {
        it.each(['slider', 'input-slider'])(
            'restores the original off-step form value after cancelling a %s edit',
            async (kind) => {
                @Component({
                    imports: [KbqSlider, KbqInputSlider, ReactiveFormsModule],
                    template: `
                        @if (withEditor) {
                            <kbq-input-slider [formControl]="control" [step]="10" (valueCommit)="commit($event)" />
                        } @else {
                            <kbq-slider [formControl]="control" [step]="10" (valueCommit)="commit($event)" />
                        }
                    `
                })
                class OffStepForm {
                    readonly withEditor = kind === 'input-slider';
                    readonly control = new FormControl(35, { nonNullable: true });
                    readonly commit = vi.fn();
                }

                const fixture = TestBed.createComponent(OffStepForm);
                const { control, commit } = fixture.componentInstance;

                await fixture.whenStable();
                const thumb: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');

                expect(thumb.value).toBe('40');
                thumb.focus();
                dispatchKeyboardEvent(thumb, 'keydown', LEFT_ARROW);
                expect(control.value).toBe(30);
                dispatchKeyboardEvent(thumb, 'keydown', ESCAPE);
                dispatchKeyboardEvent(thumb, 'keyup', LEFT_ARROW);
                expect(control.value).toBe(35);
                expect(commit).not.toHaveBeenCalled();
                await fixture.whenStable();
                expect(thumb.value).toBe('40');
            }
        );

        it.each(['slider', 'input-slider'])(
            'restores a range snapshot when the previous pair changes in %s',
            async (kind) => {
                const fixture = TestBed.createComponent(RequiredSlider);
                const host = fixture.componentInstance;
                const original: [number, number] = [20, 80];

                host.withEditor = kind === 'input-slider';
                await fixture.whenStable();
                host.control.setValue(original);
                await fixture.whenStable();

                const thumbs: NodeListOf<HTMLInputElement> =
                    fixture.nativeElement.querySelectorAll('input[type=range]');
                const [lower, upper] = thumbs;

                lower.focus();
                dispatchKeyboardEvent(lower, 'keydown', RIGHT_ARROW);
                expect(host.control.value).toEqual([21, 80]);
                expect(host.control.value).not.toBe(original);

                original[1] = 90;
                dispatchKeyboardEvent(lower, 'keydown', ESCAPE);
                dispatchKeyboardEvent(lower, 'keyup', RIGHT_ARROW);
                expect(host.control.value).toEqual([20, 80]);
                expect(host.commit).not.toHaveBeenCalled();

                await fixture.whenStable();
                expect([lower.value, upper.value]).toEqual(['20', '80']);
            }
        );

        it.each([
            ['slider', 'input[type=range]'],
            ['input-slider', 'input[type=range]'],
            ['input-slider', 'input.kbq-input']
        ])('selects the displayed minimum once in an empty required %s via %s', async (kind, selector) => {
            const fixture = TestBed.createComponent(RequiredSlider);
            const host = fixture.componentInstance;

            host.withEditor = kind === 'input-slider';
            await fixture.whenStable();
            const input: HTMLInputElement = fixture.nativeElement.querySelector(selector);
            const chooseMinimum = () => {
                input.focus();

                if (input.type === 'range') {
                    dispatchKeyboardEvent(input, 'keydown', HOME);
                    dispatchKeyboardEvent(input, 'keyup', HOME);
                } else {
                    input.value = '0';
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                }

                input.blur();
            };

            input.focus();
            input.blur();
            expect(host.control.value).toBeNull();
            expect(host.control.hasError('required')).toBe(true);
            const change = vi.fn();

            host.control.valueChanges.subscribe(change);
            chooseMinimum();
            chooseMinimum();
            expect(host.control.value).toBe(0);
            expect(host.control.valid).toBe(true);
            expect(change).toHaveBeenCalledExactlyOnceWith(0);
            expect(host.commit).toHaveBeenCalledExactlyOnceWith({
                value: 0,
                source: input.type === 'range' ? 'keyboard' : 'input'
            });
            host.control.reset();
            expect(host.control.value).toBeNull();
            expect(host.control.hasError('required')).toBe(true);
        });

        it.each(['slider', 'input-slider'])('tracks the lower bound while a single %s is empty', async (kind) => {
            const fixture = TestBed.createComponent(RequiredSlider);
            const host = fixture.componentInstance;
            const change = vi.fn();

            host.withEditor = kind === 'input-slider';
            host.min.set(20);
            host.control.valueChanges.subscribe(change);
            await fixture.whenStable();

            const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll(
                'input[type=range], input.kbq-input'
            );
            const inputCount = host.withEditor ? 2 : 1;
            const displayedValues = () => [...inputs].map(({ value }) => value);

            expect(displayedValues()).toEqual(Array(inputCount).fill('20'));
            host.min.set(10);
            await fixture.whenStable();
            expect(displayedValues()).toEqual(Array(inputCount).fill('10'));
            expect(host.control.value).toBeNull();
            expect(change).not.toHaveBeenCalled();
            expect(host.commit).not.toHaveBeenCalled();
        });

        it.each(['slider', 'input-slider'])('keeps an initially empty %s range null until selection', async (kind) => {
            const fixture = TestBed.createComponent(RequiredRangeSlider);
            const host = fixture.componentInstance;
            const change = vi.fn();
            const thumbs = (): HTMLInputElement[] => [...fixture.nativeElement.querySelectorAll('input[type=range]')];

            host.withEditor = kind === 'input-slider';
            host.control.valueChanges.subscribe(change);
            await fixture.whenStable();
            expect(thumbs().map(({ value }) => value)).toEqual(['20', '80']);
            expect(host.control.value).toBeNull();
            expect(host.control.hasError('required')).toBe(true);

            host.max.set(90);
            await fixture.whenStable();
            expect(thumbs().map(({ value }) => value)).toEqual(['20', '90']);
            const [lower] = thumbs();

            lower.focus();
            lower.blur();
            expect(host.control.value).toBeNull();
            expect(change).not.toHaveBeenCalled();

            lower.focus();
            dispatchKeyboardEvent(lower, 'keydown', HOME);
            dispatchKeyboardEvent(lower, 'keyup', HOME);
            expect(host.control.value).toEqual([20, 90]);
            expect(host.control.valid).toBe(true);
            expect(change).toHaveBeenCalledExactlyOnceWith([20, 90]);
            expect(host.commit).toHaveBeenCalledExactlyOnceWith({ value: [20, 90], source: 'keyboard' });

            host.control.reset();
            await fixture.whenStable();
            expect(thumbs().map(({ value }) => value)).toEqual(['20', '90']);
            expect(host.control.value).toBeNull();
        });

        it.each([
            ['slider', 'input[type=range]'],
            ['input-slider', 'input[type=range]'],
            ['input-slider', 'input.kbq-input']
        ])('restores null when the first edit of a required %s is cancelled via %s', async (kind, selector) => {
            const fixture = TestBed.createComponent(RequiredSlider);
            const host = fixture.componentInstance;

            host.withEditor = kind === 'input-slider';
            await fixture.whenStable();
            const input: HTMLInputElement = fixture.nativeElement.querySelector(selector);
            const change = vi.fn();

            host.control.valueChanges.subscribe(change);
            input.focus();

            if (input.type === 'range') {
                dispatchKeyboardEvent(input, 'keydown', RIGHT_ARROW);
            } else {
                input.value = '1';
                input.dispatchEvent(new Event('input', { bubbles: true }));
            }

            await vi.waitFor(() => expect(host.control.value).toBe(1));
            dispatchKeyboardEvent(input, 'keydown', ESCAPE);
            dispatchKeyboardEvent(input, 'keyup', RIGHT_ARROW);
            input.blur();
            await fixture.whenStable();
            expect(change.mock.calls).toEqual([[1], [null]]);
            expect(host.control.hasError('required')).toBe(true);
            expect(input.value).toBe('0');
            expect(host.commit).not.toHaveBeenCalled();
        });

        it('restores the empty form value when the first pointer gesture is cancelled', async () => {
            const fixture = TestBed.createComponent(RequiredSlider);
            const { control, commit } = fixture.componentInstance;

            await fixture.whenStable();
            const surface: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__surface');
            const rail: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__rail');

            vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 10));
            surface.setPointerCapture = vi.fn();
            surface.hasPointerCapture = () => false;
            surface.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, clientX: 60, isPrimary: true }));
            expect(control.value).toBe(60);
            surface.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1 }));
            expect(control.value).toBeNull();
            expect(control.hasError('required')).toBe(true);
            expect(commit).not.toHaveBeenCalled();
        });

        it('updates a focused numeric field when its scale changes before editing starts', async () => {
            const fixture = TestBed.createComponent(KbqInputSlider);

            fixture.componentRef.setInput('value', 80);
            await fixture.whenStable();
            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');
            const thumb: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');

            editor.focus();
            fixture.componentRef.setInput('max', 50);
            await fixture.whenStable();
            expect(editor.value).toBe('50');
            expect(thumb.value).toBe('50');
        });

        it('uses the parent NgForm to show and clear submission errors for both sliders', async () => {
            @Component({
                imports: [FormsModule, KbqFormFieldModule, KbqSlider, KbqInputSlider],
                template: `
                    <form>
                        <kbq-form-field>
                            <kbq-slider name="volume" required [ngModel]="null" [errorStateMatcher]="matcher" />
                            <kbq-error>Choose a volume</kbq-error>
                        </kbq-form-field>
                        <kbq-form-field>
                            <kbq-input-slider name="balance" required [ngModel]="null" [errorStateMatcher]="matcher" />
                            <kbq-error>Choose a balance</kbq-error>
                        </kbq-form-field>
                        <button type="submit">Submit</button>
                    </form>
                `
            })
            class TemplateDrivenSliders {
                readonly matcher = new ShowOnFormSubmitErrorStateMatcher();
            }

            const fixture = TestBed.createComponent(TemplateDrivenSliders);

            await fixture.whenStable();
            const form: HTMLFormElement = fixture.nativeElement.querySelector('form');
            const errors = () => Array.from(form.querySelectorAll('kbq-error'), (error) => error.textContent);

            expect(errors()).toEqual([]);
            form.requestSubmit();
            await fixture.whenStable();
            expect(errors()).toEqual(['Choose a volume', 'Choose a balance']);
            form.reset();
            await fixture.whenStable();
            expect(errors()).toEqual([]);
        });

        it('supports reactive writes, touched/dirty, reset and disabled', async () => {
            const fixture = TestBed.createComponent(TestForms);

            fixture.detectChanges();
            await fixture.whenStable();
            const input: HTMLInputElement = fixture.nativeElement.querySelector('kbq-slider input');

            input.focus();
            dispatchKeyboardEvent(input, 'keydown', END);
            dispatchKeyboardEvent(input, 'keyup', END);
            fixture.detectChanges();
            expect(input.value).toBe('100');
            expect(fixture.componentInstance.control.value).toBe(35);
            expect(fixture.componentInstance.control.touched).toBe(false);

            input.blur();
            fixture.detectChanges();
            expect(fixture.componentInstance.control.value).toBe(100);
            expect(fixture.componentInstance.control.dirty).toBe(true);
            expect(fixture.componentInstance.control.touched).toBe(true);
            fixture.componentInstance.control.reset();
            fixture.detectChanges();
            expect(input.value).toBe('35');
            fixture.componentInstance.control.disable();
            fixture.detectChanges();
            expect(input.disabled).toBe(true);
            fixture.componentInstance.control.enable();
            fixture.detectChanges();
            expect(input.disabled).toBe(false);
        });

        it('keeps a crossing draft when the user chooses a mark label', async () => {
            const fixture = TestBed.createComponent(KbqInputSlider);
            const slider = fixture.componentInstance;
            const commits = vi.fn();

            fixture.componentRef.setInput('value', [20, 80]);
            fixture.componentRef.setInput('thumbCollisionBehavior', 'swap');
            fixture.componentRef.setInput('marks', [{ value: 40, label: '40' }]);
            slider.valueCommit.subscribe(commits);
            await fixture.whenStable();

            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');
            const label: HTMLElement = fixture.nativeElement.querySelector('.kbq-slider__mark-label');

            editor.focus();
            editor.value = '90';
            editor.dispatchEvent(new Event('input', { bubbles: true }));
            expect(slider.value()).toEqual([20, 80]);
            label.click();
            expect(slider.value()).toEqual([40, 90]);
            expect(commits.mock.calls).toEqual([
                [{ value: [80, 90], source: 'input' }],
                [{ value: [40, 90], source: 'pointer' }]
            ]);
        });

        it('flushes a crossing draft once when focus leaves an updateOn blur input slider', async () => {
            @Component({
                imports: [ReactiveFormsModule, KbqInputSlider],
                template: `
                    <kbq-input-slider thumbCollisionBehavior="swap" [formControl]="control" />
                `
            })
            class RangeForm {
                readonly control = new FormControl<KbqSliderValue>([20, 80], { updateOn: 'blur' });
            }

            const fixture = TestBed.createComponent(RangeForm);
            const { control } = fixture.componentInstance;
            const slider = fixture.debugElement.query(By.directive(KbqInputSlider)).injector.get(KbqInputSlider);
            const commit = vi.fn();

            slider.valueCommit.subscribe(commit);
            fixture.detectChanges();
            await fixture.whenStable();

            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');
            const thumb: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');

            thumb.focus();
            editor.focus();
            expect(slider.focused()).toBe(true);
            expect(control.untouched).toBe(true);

            editor.value = '90';
            editor.dispatchEvent(new Event('input', { bubbles: true }));
            expect(control.value).toEqual([20, 80]);
            editor.blur();

            expect(slider.focused()).toBe(false);
            expect(control.touched).toBe(true);
            expect(control.value).toEqual([80, 90]);
            expect(commit).toHaveBeenCalledExactlyOnceWith({ value: [80, 90], source: 'input' });
        });

        it('links a form label, hint and validation error to the thumb', async () => {
            const fixture = TestBed.createComponent(TestForms);

            fixture.componentInstance.control.markAsTouched();
            fixture.detectChanges();
            await fixture.whenStable();
            const input: HTMLInputElement = fixture.nativeElement.querySelector('kbq-slider input');
            const label = fixture.nativeElement.querySelector('.kbq-form-field__label');

            expect(label.id).toMatch(/^kbq-slider-.+-label$/);
            expect(input.getAttribute('aria-labelledby')).toBe(label.id);
            expect(input.getAttribute('aria-invalid')).toBe('true');
            const ids = input.getAttribute('aria-describedby')!.split(' ');

            expect(ids).toContain(fixture.nativeElement.querySelector('kbq-hint').id);
            expect(ids).toContain(fixture.nativeElement.querySelector('kbq-error').id);
            await expect(fixture.nativeElement).toHaveNoViolations();
        });

        it('focuses the thumb and shows its focus ring when the form label is clicked', () => {
            const fixture = TestBed.createComponent(TestForms);

            fixture.detectChanges();
            const slider: HTMLElement = fixture.nativeElement.querySelector('kbq-slider');
            const thumb = slider.querySelector('input[type=range]');
            const label: HTMLElement = fixture.nativeElement.querySelector('kbq-label');

            label.click();
            fixture.detectChanges();

            expect(document.activeElement).toBe(thumb);
            expect(slider.classList.contains('kbq-slider_focus-visible')).toBe(true);
        });

        it('serializes the updated number and both range bounds as named hidden inputs', () => {
            @Component({
                imports: [KbqSlider, KbqInputSlider],
                template: `
                    <form>
                        <kbq-slider name="amount" [value]="70" />
                        <kbq-input-slider name="limit" [value]="[20, 80]" />
                        <kbq-slider [value]="15" />
                        <kbq-slider name="disabled" disabled [value]="65" />
                    </form>
                `
            })
            class NamedSliders {}

            const fixture = TestBed.createComponent(NamedSliders);

            fixture.detectChanges();
            const form: HTMLFormElement = fixture.nativeElement.querySelector('form');
            const amount = form.querySelector('kbq-slider input[type=range]')!;
            const upper = form.querySelectorAll('kbq-input-slider input[type=range]')[1];

            dispatchKeyboardEvent(amount, 'keydown', RIGHT_ARROW);
            dispatchKeyboardEvent(upper, 'keydown', LEFT_ARROW);
            fixture.detectChanges();

            expect(Array.from(new FormData(form))).toEqual([
                ['amount', '71'],
                ['limit[0]', '20'],
                ['limit[1]', '79']
            ]);
        });

        it('serializes the committed value inside native form handlers before rendering', async () => {
            @Component({
                imports: [KbqSlider, KbqInputSlider],
                template: `
                    <form #nativeForm>
                        <kbq-slider name="amount" [value]="10" (valueCommit)="record(nativeForm)" />
                        <kbq-input-slider name="limit" [value]="[20, 80]" (valueCommit)="record(nativeForm)" />
                    </form>
                `
            })
            class NamedSliders {
                readonly record = vi.fn((form: HTMLFormElement) => [...new FormData(form).entries()]);
            }

            const fixture = TestBed.createComponent(NamedSliders);

            await fixture.whenStable();
            const thumb: HTMLInputElement = fixture.nativeElement.querySelector('kbq-slider input[type=range]');
            const editor: HTMLInputElement = fixture.nativeElement.querySelector('kbq-input-slider input.kbq-input');
            const { record } = fixture.componentInstance;

            thumb.focus();
            dispatchKeyboardEvent(thumb, 'keydown', RIGHT_ARROW);
            dispatchKeyboardEvent(thumb, 'keyup', RIGHT_ARROW);
            editor.focus();
            dispatchKeyboardEvent(editor, 'keydown', UP_ARROW);

            expect(record.mock.results.map(({ value }) => value)).toEqual([
                [
                    ['amount', '11'],
                    ['limit[0]', '20'],
                    ['limit[1]', '80']
                ],
                [
                    ['amount', '11'],
                    ['limit[0]', '21'],
                    ['limit[1]', '80']
                ]
            ]);
        });

        it('applies units and the configured accessible value formatter to the numeric editor', async () => {
            const fixture = TestBed.createComponent(KbqInputSlider);

            fixture.componentRef.setInput('value', 20.5);
            fixture.componentRef.setInput('step', 0.1);
            fixture.componentRef.setInput('unit', 'кПа');
            await fixture.whenStable();
            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');

            expect(editor.getAttribute('aria-valuetext')).toBe(`${editor.value} кПа`);
            fixture.componentRef.setInput('displayWith', (value: number) => `Давление ${value}`);
            await fixture.whenStable();
            expect(editor.getAttribute('aria-valuetext')).toBe('Давление 20.5');
        });

        it('applies per-instance accessible labels to both parts of the input slider', async () => {
            @Component({
                imports: [KbqInputSlider],
                template: `
                    <kbq-input-slider
                        [value]="[20, 30]"
                        [localeOverrides]="{ a11y: { sliderStart: 'Budget floor' } }"
                    />
                `
            })
            class LocalizedSlider {}

            const fixture = TestBed.createComponent(LocalizedSlider);

            fixture.detectChanges();
            await fixture.whenStable();
            const editors = fixture.nativeElement.querySelectorAll('input.kbq-input');
            const thumbs = fixture.nativeElement.querySelectorAll('input[type=range]');

            expect(editors[0].getAttribute('aria-label')).toBe('Budget floor');
            expect(thumbs[0].getAttribute('aria-label')).toBe('Budget floor');
        });

        it('calculates every push draft from the range at the start of editing', async () => {
            const fixture = TestBed.createComponent(KbqInputSlider);

            fixture.componentRef.setInput('value', [20, 60]);
            fixture.componentRef.setInput('thumbCollisionBehavior', 'push');
            fixture.detectChanges();
            await fixture.whenStable();
            const editor: HTMLInputElement = fixture.nativeElement.querySelectorAll('input.kbq-input')[1];

            editor.focus();
            expect(document.activeElement).toBe(editor);

            for (const digit of ['1', '15']) {
                editor.value = digit;
                editor.dispatchEvent(new Event('input', { bubbles: true }));
                await vi.waitFor(() =>
                    expect(fixture.componentInstance.value()).toEqual([Number(digit), Number(digit)])
                );
            }

            editor.blur();
            expect(fixture.componentInstance.value()).toEqual([15, 15]);
        });

        it('consumes Escape only while the numeric editor has a draft', async () => {
            const fixture = TestBed.createComponent(KbqInputSlider);

            fixture.detectChanges();
            await fixture.whenStable();
            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');
            const escape = () => dispatchKeyboardEvent(editor, 'keydown', ESCAPE).defaultPrevented;

            editor.focus();
            expect(escape()).toBe(false);
            editor.value = '8';
            editor.dispatchEvent(new Event('input', { bubbles: true }));
            expect(escape()).toBe(true);
            expect(editor.value).toBe('0');
            expect(escape()).toBe(false);
        });

        it('swaps range editors across the minimum gap with one arrow in either direction', async () => {
            const fixture = TestBed.createComponent(KbqInputSlider);
            const slider = fixture.componentInstance;
            const commits = vi.fn();

            fixture.componentRef.setInput('value', [20, 30]);
            fixture.componentRef.setInput('minDistance', 10);
            fixture.componentRef.setInput('thumbCollisionBehavior', 'swap');
            slider.valueCommit.subscribe(commits);
            await fixture.whenStable();
            const [lower, upper] = fixture.nativeElement.querySelectorAll('input.kbq-input');

            lower.focus();
            dispatchKeyboardEvent(lower, 'keydown', UP_ARROW);
            expect(slider.value()).toEqual([30, 40]);
            expect(document.activeElement).toBe(upper);
            dispatchKeyboardEvent(upper, 'keydown', DOWN_ARROW);
            expect(slider.value()).toEqual([20, 30]);
            expect(document.activeElement).toBe(lower);
            expect(commits.mock.calls).toEqual([
                [{ value: [30, 40], source: 'input' }],
                [{ value: [20, 30], source: 'input' }]
            ]);
        });

        it.each(['arrows', 'stepper'])('commits editor %s immediately and keeps typing as a draft', async (method) => {
            const fixture = TestBed.createComponent(KbqInputSlider);
            const slider = fixture.componentInstance;
            const commits = vi.fn();

            fixture.componentRef.setInput('value', 10);
            fixture.componentRef.setInput('max', 11);
            slider.valueCommit.subscribe(commits);
            fixture.detectChanges();
            await fixture.whenStable();

            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');
            const stepper: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('kbq-stepper .kbq-icon');
            const step = (direction: 'up' | 'down') => {
                if (method === 'arrows') {
                    dispatchKeyboardEvent(editor, 'keydown', direction === 'up' ? UP_ARROW : DOWN_ARROW);
                } else {
                    const button = stepper[direction === 'up' ? 0 : 1];

                    button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
                    button.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
                }
            };

            editor.focus();
            step('up');
            expect(commits).toHaveBeenCalledExactlyOnceWith({ value: 11, source: 'input' });
            expect(dispatchKeyboardEvent(editor, 'keydown', ESCAPE).defaultPrevented).toBe(false);

            step('up');
            expect(commits).toHaveBeenCalledTimes(1);
            step('down');
            expect(commits).toHaveBeenNthCalledWith(2, { value: 10, source: 'input' });

            editor.blur();
            expect(commits).toHaveBeenCalledTimes(2);

            editor.focus();
            editor.value = '8';
            editor.dispatchEvent(new Event('input', { bubbles: true }));
            await vi.waitFor(() => expect(slider.value()).toBe(8));
            expect(commits).toHaveBeenCalledTimes(2);
            editor.blur();
            expect(commits).toHaveBeenCalledTimes(3);
            expect(commits).toHaveBeenLastCalledWith({ value: 8, source: 'input' });
        });

        it('keeps subsequent fractional text while the editor stays focused after a form write', async () => {
            const fixture = TestBed.createComponent(KbqInputSlider);

            fixture.detectChanges();
            await fixture.whenStable();
            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');

            editor.focus();
            expect(document.activeElement).toBe(editor);
            fixture.componentInstance.writeValue(10);
            fixture.detectChanges();
            await fixture.whenStable();

            editor.value = '2,5';
            editor.dispatchEvent(new Event('input', { bubbles: true }));
            await vi.waitFor(() => expect(fixture.componentInstance.value()).toBe(3));
            fixture.detectChanges();
            await fixture.whenStable();
            expect(editor.value).toBe('2,5');
            editor.blur();
            expect(editor.value).toBe('3');
        });

        it('keeps an external write silent while a numeric field has an unfinished draft', async () => {
            const fixture = TestBed.createComponent(KbqInputSlider);
            const changes = vi.fn();
            const commits = vi.fn();

            fixture.componentInstance.valueChange.subscribe(changes);
            fixture.componentInstance.valueCommit.subscribe(commits);
            fixture.detectChanges();
            await fixture.whenStable();
            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');

            editor.focus();
            expect(document.activeElement).toBe(editor);
            editor.value = '58';
            editor.dispatchEvent(new Event('input', { bubbles: true }));
            fixture.componentInstance.writeValue(42);
            await new Promise((resolve) => setTimeout(resolve));
            fixture.detectChanges();
            editor.blur();
            expect(editor.value).toBe('42');
            expect(fixture.componentInstance.value()).toBe(42);
            expect(changes).not.toHaveBeenCalled();
            expect(commits).not.toHaveBeenCalled();
        });

        it('keeps the external binding when an old draft loses focus', async () => {
            const fixture = TestBed.createComponent(KbqInputSlider);

            fixture.componentRef.setInput('value', 70);
            fixture.detectChanges();
            await fixture.whenStable();
            const editor: HTMLInputElement = fixture.nativeElement.querySelector('input.kbq-input');
            const commits = vi.fn();

            fixture.componentInstance.valueCommit.subscribe(commits);
            editor.focus();
            expect(document.activeElement).toBe(editor);
            editor.value = '58';
            editor.dispatchEvent(new Event('input', { bubbles: true }));
            await vi.waitFor(() => expect(fixture.componentInstance.value()).toBe(58));

            fixture.componentRef.setInput('value', 42);
            fixture.detectChanges();
            editor.blur();

            expect(editor.value).toBe('42');
            expect(fixture.componentInstance.value()).toBe(42);
            expect(commits).not.toHaveBeenCalled();
        });

        it('synchronizes numeric drafts with a range without erasing an empty edit', async () => {
            const fixture = TestBed.createComponent(TestForms);

            fixture.detectChanges();
            await fixture.whenStable();
            const hybrid = fixture.debugElement.query(By.directive(KbqInputSlider));
            const input: HTMLInputElement = hybrid.nativeElement.querySelector('input.kbq-input');

            await vi.waitFor(() => expect(input.value).toBe('20'));
            input.focus();
            expect(document.activeElement).toBe(input);
            input.value = '';
            input.dispatchEvent(new Event('input', { bubbles: true }));
            await vi.waitFor(() => {
                fixture.detectChanges();
                expect(input.value).toBe('');
            });
            expect(fixture.componentInstance.value).toEqual([20, 80]);
            input.blur();
            fixture.detectChanges();
            expect(input.value).toBe('20');
        });
    });

    describe.each(['slider', 'input-slider'] as const)('%s ErrorStateMatcher', (kind) => {
        const setup = async (matcher?: ErrorStateMatcher) => {
            const fixture = TestBed.createComponent(SliderWithErrorStateMatcher);
            const host = fixture.componentInstance;

            host.withEditor = kind === 'input-slider';
            host.matcher.set(matcher);
            await fixture.whenStable();

            const field = fixture.debugElement.query(By.directive(KbqFormField));
            const root: HTMLElement = field.nativeElement;
            const inputs = Array.from(root.querySelectorAll<HTMLInputElement>('input[type=range], input.kbq-input'));
            const expectError = (shown: boolean) => {
                expect(field.injector.get(KbqFormField).control().errorState()).toBe(shown);
                expect(root.classList.contains('kbq-form-field_invalid')).toBe(shown);
                const error = root.querySelector('kbq-error');

                expect(error?.textContent).toBe(shown ? 'At least 40' : undefined);

                for (const input of inputs) {
                    expect(input.getAttribute('aria-invalid') === 'true').toBe(shown);
                    expect(input.getAttribute('aria-describedby')?.split(' ') ?? []).toEqual(error ? [error.id] : []);
                }
            };

            return {
                fixture,
                host,
                inputs,
                expectError,
                form: fixture.debugElement.query(By.directive(FormGroupDirective))
            };
        };

        it('shows the default error when focus leaves the control and clears it when valid', async () => {
            const { fixture, host, inputs, expectError } = await setup();

            expect(inputs).toHaveLength(kind === 'input-slider' ? 2 : 1);
            expectError(false);

            for (const input of inputs) {
                input.focus();
                await fixture.whenStable();
                expect(host.form.controls.volume.untouched).toBe(true);
                expectError(false);
            }

            inputs[inputs.length - 1].blur();
            await fixture.whenStable();
            expect(host.form.controls.volume.touched).toBe(true);
            expectError(true);

            host.form.controls.volume.setValue(45);
            await fixture.whenStable();
            expectError(false);
        });

        it.each([
            { name: 'default', matcher: undefined },
            { name: 'submit-only', matcher: new ShowOnFormSubmitErrorStateMatcher() }
        ])('shows the $name error on submit and clears it on reset', async ({ matcher }) => {
            const { fixture, host, form, expectError } = await setup(matcher);

            expectError(false);
            form.nativeElement.querySelector('button[type=submit]').click();
            await fixture.whenStable();
            expect(host.form.controls.volume.untouched).toBe(true);
            expectError(true);
            form.nativeElement.reset();
            await fixture.whenStable();
            expectError(false);
        });

        it('keeps a submit-only error hidden after blur', async () => {
            const { fixture, host, inputs, expectError } = await setup(new ShowOnFormSubmitErrorStateMatcher());

            inputs[0].focus();
            inputs[0].blur();
            await fixture.whenStable();
            expect(host.form.controls.volume.touched).toBe(true);
            expectError(false);
        });

        it('shows a dirty error after an edit but keeps it hidden after blur alone', async () => {
            const { fixture, host, inputs, expectError } = await setup(new ShowOnControlDirtyErrorStateMatcher());
            const thumb: HTMLInputElement = fixture.nativeElement.querySelector('input[type=range]');

            inputs[0].focus();
            inputs[0].blur();
            await fixture.whenStable();
            expectError(false);
            dispatchKeyboardEvent(thumb, 'keydown', RIGHT_ARROW);
            await fixture.whenStable();
            expect(host.form.controls.volume.dirty).toBe(true);
            expectError(true);
        });

        it('passes the outer control and form to the provided matcher and lets the input override it', async () => {
            const provided: ErrorStateMatcher = { isErrorState: (control) => !!control?.untouched };
            const isErrorState = vi.spyOn(provided, 'isErrorState');

            TestBed.configureTestingModule({ providers: [kbqErrorStateMatcherProvider(provided)] });
            const { fixture, host, form, expectError } = await setup();

            expect(isErrorState).toHaveBeenCalledWith(host.form.controls.volume, form.injector.get(FormGroupDirective));
            expectError(true);
            host.matcher.set({ isErrorState: (control) => !!control?.valid });
            await fixture.whenStable();
            expectError(false);
            host.form.controls.volume.setValue(45);
            await fixture.whenStable();
            expectError(true);
            host.form.controls.volume.setValue(35);
            await fixture.whenStable();
            expectError(false);
            host.matcher.set(undefined);
            await fixture.whenStable();
            expectError(true);
        });
    });
});
