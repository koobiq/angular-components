import { FocusMonitor } from '@angular/cdk/a11y';
import { TAB } from '@angular/cdk/keycodes';
import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectorRef, Component, type DebugElement, inject, LOCALE_ID, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { By } from '@angular/platform-browser';
import type { DateTime } from 'luxon';
import { KbqLuxonDateModule } from '@koobiq/angular-luxon-adapter/adapter';
import { DateAdapter, DateFormatter, dispatchKeyboardEvent } from '@koobiq/components/core';
import {
    type KbqFilter,
    KbqFilterBar,
    KbqFilterBarModule,
    type KbqFilterBarNameResolver,
    kbqFilterBarNameResolverProvider,
    type KbqPipe,
    type KbqPipeTemplate,
    KbqPipeTypes
} from '@koobiq/components/filter-bar';
import { KbqBasePipe } from './base-pipe';
import { KbqPipeDatetimeComponent } from './pipe-datetime';
import { registerPipeStatesTests, setInputModality, stubReturnButton } from './pipe-states.spec-helper';

const PIPE_TEMPLATE_ID = 'TestDatetime';

const PRESET_VALUES = [
    { name: 'Last 24 hours', start: { days: -1 }, end: null },
    { name: 'Last 7 days', start: { days: -7 }, end: null }
];

const createPipe = (overrides: Partial<KbqPipe>): KbqPipe => ({
    name: 'test',
    id: PIPE_TEMPLATE_ID,
    type: KbqPipeTypes.Datetime,
    value: null,
    cleanable: false,
    removable: false,
    disabled: false,
    ...overrides
});

const createFilter = (pipes: KbqPipe[]): KbqFilter => ({
    name: 'TestFilter',
    readonly: false,
    disabled: false,
    changed: false,
    saved: false,
    pipes
});

@Component({
    selector: 'test-app',
    imports: [KbqFilterBarModule, KbqLuxonDateModule],
    template: `
        <kbq-filter-bar [pipeTemplates]="pipeTemplates" [(filter)]="activeFilter">
            @for (pipe of activeFilter?.pipes; track pipe) {
                <ng-container *kbqPipe="pipe" />
            }
            <kbq-pipe-add />
            <kbq-filter-reset />
        </kbq-filter-bar>
    `
})
class TestComponent {
    readonly changeDetectorRef = inject(ChangeDetectorRef);

    activeFilter: KbqFilter | null = null;
    pipeTemplates: KbqPipeTemplate[] = [
        {
            name: 'Datetime',
            id: PIPE_TEMPLATE_ID,
            type: KbqPipeTypes.Datetime,
            values: PRESET_VALUES,
            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
}

describe('KbqPipeDatetimeComponent', () => {
    let fixture: ComponentFixture<TestComponent>;
    let filterBarDebugElement: DebugElement;
    let adapter: DateAdapter<DateTime>;

    const translations = signal<Record<string, string>>({ 'filters.lastDay': 'Last day' });

    const resolver = vi.fn<KbqFilterBarNameResolver>(({ key, fallback }) => translations()[key] ?? fallback);

    const originalStructuredClone = window.structuredClone;

    beforeAll(() => {
        window.structuredClone = (value) => JSON.parse(JSON.stringify(value));
    });

    afterAll(() => {
        window.structuredClone = originalStructuredClone;
    });

    afterEach(() => vi.useRealTimers());

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqFilterBarModule, KbqLuxonDateModule, TestComponent],
            providers: [
                { provide: LOCALE_ID, useValue: 'ru-RU' },
                DateFormatter,
                kbqFilterBarNameResolverProvider(resolver)
            ]
        })
            .overrideComponent(KbqPipeDatetimeComponent, {
                set: {
                    providers: [{ provide: KbqBasePipe, useExisting: KbqPipeDatetimeComponent }]
                }
            })
            .compileComponents();

        adapter = TestBed.inject(DateAdapter);
        // One "today" for the spec and the component: two reads apart in time fall on different days when a run
        // crosses midnight.
        const frozenToday = adapter.today();

        adapter.today = () => frozenToday;
    });

    const getPipeComponent = (index: number = 0): KbqPipeDatetimeComponent<DateTime> => {
        const pipes = fixture.debugElement.queryAll(By.css('kbq-pipe-datetime'));

        return pipes[index].componentInstance;
    };

    const getFilterBar = (): KbqFilterBar => filterBarDebugElement.componentInstance;

    const asInternal = (component: KbqPipeDatetimeComponent<DateTime>) => component as any;

    const setupSinglePipe = (pipeOverrides: Partial<KbqPipe>) => {
        fixture = TestBed.createComponent(TestComponent);
        filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        fixture.componentInstance.activeFilter = createFilter([createPipe(pipeOverrides)]);
        fixture.detectChanges();
    };

    const createCustomRangeValue = () => {
        const start = adapter.today().minus({ days: 3 }).set({ hour: 9, minute: 15, second: 0, millisecond: 0 });
        const end = adapter.today().set({ hour: 18, minute: 45, second: 0, millisecond: 0 });

        return {
            start,
            end,
            value: {
                start: start.toISO(),
                end: end.toISO()
            }
        };
    };

    registerPipeStatesTests({
        label: 'Datetime',
        pipeClass: 'kbq-pipe__datetime',
        createPipe,
        createFilter,
        nonEmptyValue: () => createCustomRangeValue().value,
        createContext: () => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));

            return { fixture, filterBar: filterBarDebugElement };
        }
    });

    describe('formattedValue', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should return preset name when value has name', () => {
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: PRESET_VALUES[0] })]);
            fixture.detectChanges();

            expect(getPipeComponent().formattedValue).toBe(PRESET_VALUES[0].name);
        });

        it('should return formatted range for custom period', () => {
            const { start, end, value } = createCustomRangeValue();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value })]);
            fixture.detectChanges();

            const component = getPipeComponent();
            const spy = vi
                .spyOn(asInternal(component).formatter, 'rangeShortDateTime')
                .mockReturnValue('formatted datetime range');

            expect(component.formattedValue).toBe('formatted datetime range');
            expect(spy).toHaveBeenCalledWith(start, end);
        });
    });

    describe('isEmpty', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should be empty when value is null', () => {
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: null })]);
            fixture.detectChanges();

            expect(getPipeComponent().isEmpty).toBe(true);
        });

        it('should not be empty when value has preset name', () => {
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: PRESET_VALUES[0] })]);
            fixture.detectChanges();

            expect(getPipeComponent().isEmpty).toBe(false);
        });

        it('should not be empty when value contains valid custom range', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ value: createCustomRangeValue().value })
            ]);
            fixture.detectChanges();

            expect(getPipeComponent().isEmpty).toBe(false);
        });

        it('should be empty when custom range is incomplete', () => {
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ value: { start: adapter.today().toISO() } })
            ]);
            fixture.detectChanges();

            expect(getPipeComponent().isEmpty).toBe(true);
        });
    });

    describe('defaultStart / defaultEnd', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        it('should use start and end of today as defaults when pipe is empty', () => {
            const today = adapter.today();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: null })]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(component.defaultStart.equals(today.startOf('day'))).toBe(true);
            expect(component.defaultEnd.equals(today.endOf('day'))).toBe(true);
        });

        it('should build defaults from relative preset value', () => {
            const today = adapter.today();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: PRESET_VALUES[0] })]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(adapter.sameDate(component.defaultStart, today.plus(PRESET_VALUES[0].start as any))).toBe(true);
            expect(adapter.sameDate(component.defaultEnd, today)).toBe(true);
        });

        it('should clamp defaultEnd when the configured max is earlier than the raw default', () => {
            const max = adapter.today();

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    maxDateTime: max.toISO()
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: null })]);
            fixture.detectChanges();

            const component = getPipeComponent();
            const internal = asInternal(component);

            // raw default end is end of today, which is after max ('now') -> clamps down to max
            expect(component.defaultStart.equals(adapter.today().startOf('day'))).toBe(true);
            expect(adapter.compareDateTime(component.defaultEnd, internal.max)).toBe(0);
        });
    });

    describe('showPeriod', () => {
        beforeEach(() => {
            setupSinglePipe({ value: PRESET_VALUES[0] });
        });

        it('should switch to custom period mode and initialize form', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const internal = asInternal(component);
            const updatePosition = vi.fn();

            internal.popover = () => ({ updatePosition });
            internal.showStartCalendar.set(true);
            internal.showEndCalendar.set(true);

            component.showPeriod();

            expect(internal.isListMode()).toBe(false);
            expect(internal.showStartCalendar()).toBe(false);
            expect(internal.showEndCalendar()).toBe(false);
            expect(internal.formGroup).toBeDefined();
            expect(internal.formGroup.controls.start.value.equals(component.defaultStart)).toBe(true);
            expect(internal.formGroup.controls.end.value.equals(component.defaultEnd)).toBe(true);

            await vi.runOnlyPendingTimersAsync();

            expect(updatePosition).toHaveBeenCalledWith(true);
        });

        /**
         * The "back" button must always receive focus (the period list it replaces is destroyed), but with
         * the origin the user actually interacted with — the ring is painted off `.cdk-keyboard-focused`.
         */
        const shouldFocusReturnButtonWith = async (modality: 'mouse' | 'keyboard') => {
            const component = getPipeComponent();
            const internal = asInternal(component);
            const focusViaSpy = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');

            internal.popover = () => ({ updatePosition: vi.fn() });
            internal.returnButton = stubReturnButton();

            setInputModality(modality);

            component.showPeriod();
            await vi.runOnlyPendingTimersAsync();

            expect(focusViaSpy).toHaveBeenCalledWith(
                expect.objectContaining({ nativeElement: expect.any(HTMLButtonElement) }),
                modality
            );
        };

        it('should focus the "back" button with the keyboard origin when opened from the keyboard', async () => {
            vi.useFakeTimers();

            await shouldFocusReturnButtonWith('keyboard');
        });

        it('should focus the "back" button with the mouse origin when opened with the mouse', async () => {
            vi.useFakeTimers();

            await shouldFocusReturnButtonWith('mouse');
        });

        it('should reposition after moving focus, so the reposition measures what that focus opens', async () => {
            vi.useFakeTimers();

            const internal = asInternal(getPipeComponent());
            const focusViaSpy = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');
            const updatePosition = vi.fn();

            internal.popover = () => ({ updatePosition });
            internal.returnButton = stubReturnButton();

            getPipeComponent().showPeriod();
            await vi.runOnlyPendingTimersAsync();

            expect(focusViaSpy.mock.invocationCallOrder[0]).toBeLessThan(updatePosition.mock.invocationCallOrder[0]);
        });

        it('should render the "back" button and focus it when the template has presets', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            component.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            component.showPeriod();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const returnButton = overlayContainer.querySelector('.kbq-date-period__header button');

            expect(returnButton).not.toBeNull();
            expect(document.activeElement).toBe(returnButton);
        });
    });

    describe('showList', () => {
        beforeEach(() => {
            setupSinglePipe({ value: PRESET_VALUES[0] });
        });

        it('should switch back to preset list', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const internal = asInternal(component);
            const updatePosition = vi.fn();
            const focus = vi.fn();

            internal.popover = () => ({ updatePosition });
            internal.listSelection = () => ({ focus });
            internal.isListMode.set(false);

            component.showList();

            expect(internal.isListMode()).toBe(true);
            expect(updatePosition).toHaveBeenCalledWith(true);

            await vi.runOnlyPendingTimersAsync();

            expect(focus).toHaveBeenCalled();
        });
    });

    describe('open', () => {
        beforeEach(() => {
            setupSinglePipe({ value: null });
        });

        it('should call popover.show()', () => {
            const component = getPipeComponent();
            const show = vi.fn();

            asInternal(component).popover = () => ({ show });
            component.open();

            expect(show).toHaveBeenCalled();
        });
    });

    describe('onSelect', () => {
        beforeEach(() => {
            setupSinglePipe({ value: null });
        });

        it('should set data.value, emit onChangePipe, hide popover and restore focus', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const filterBar = getFilterBar();
            const spy = vi.fn();
            const hide = vi.fn();
            const focusViaSpy = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');

            asInternal(component).popover = () => ({ hide });
            filterBar.onChangePipe.subscribe(spy);

            component.onSelect({ name: 'test', start: '', end: '' });

            expect(component.data.value).toEqual({ name: 'test', start: '', end: '' });
            expect(spy).toHaveBeenCalledWith(component.data);
            expect(hide).toHaveBeenCalled();

            await vi.runOnlyPendingTimersAsync();

            expect(focusViaSpy).toHaveBeenCalledWith(expect.any(HTMLButtonElement), expect.anything());
        });
    });

    describe('onApplyPeriod', () => {
        beforeEach(() => {
            setupSinglePipe({ value: null });
        });

        it('should save custom period as ISO strings, emit onChangePipe and restore focus', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const internal = asInternal(component);
            const filterBar = getFilterBar();
            const spy = vi.fn();
            const hide = vi.fn();
            const focusViaSpy = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');
            const start = adapter.today().minus({ days: 5 }).set({ hour: 8, minute: 30, second: 0, millisecond: 0 });
            const end = adapter.today().set({ hour: 17, minute: 5, second: 0, millisecond: 0 });

            internal.popover = () => ({ hide });
            internal.formGroup = new FormGroup({
                start: new FormControl(start),
                end: new FormControl(end)
            });
            filterBar.onChangePipe.subscribe(spy);

            component.onApplyPeriod();

            expect(component.data.value).toEqual({
                start: start.toISO(),
                end: end.toISO()
            });
            expect(spy).toHaveBeenCalledWith(component.data);
            expect(hide).toHaveBeenCalled();

            await vi.runOnlyPendingTimersAsync();

            expect(focusViaSpy).toHaveBeenCalledWith(expect.any(HTMLButtonElement), expect.anything());
        });
    });

    describe('disabled', () => {
        beforeEach(() => {
            setupSinglePipe({ value: null });
        });

        it('should be false for valid dates', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);

            internal.formGroup = new FormGroup({
                start: new FormControl(adapter.today().minus({ days: 1 })),
                end: new FormControl(adapter.today())
            });

            expect(component.disabled).toBe(false);
        });

        it('should be true when controls do not contain date instances', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);

            internal.formGroup = new FormGroup({
                start: new FormControl('wrong'),
                end: new FormControl('wrong')
            });

            expect(component.disabled).toBe(true);
        });

        it('should be true when start control is invalid', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);

            component.showPeriod();
            internal.formGroup.controls.start.setErrors({ invalid: true });

            expect(component.disabled).toBe(true);
        });

        it('should be true when end control is invalid', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);

            component.showPeriod();
            internal.formGroup.controls.end.setErrors({ invalid: true });

            expect(component.disabled).toBe(true);
        });
    });

    describe('isPeriodInverted', () => {
        beforeEach(() => {
            setupSinglePipe({ value: null });
        });

        it('should be true when start is later than end', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);
            const start = adapter.today().set({ hour: 18, minute: 0, second: 0, millisecond: 0 });

            component.showPeriod();
            internal.formGroup.controls.start.setValue(start);
            internal.formGroup.controls.end.setValue(start.minus({ hours: 3 }));

            expect(internal.isPeriodInverted).toBe(true);
        });

        it('should be true for a same-day period inverted only by its time part', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);
            const day = adapter.today().startOf('day');

            component.showPeriod();
            internal.formGroup.controls.start.setValue(day.set({ hour: 18 }));
            internal.formGroup.controls.end.setValue(day.set({ hour: 9 }));

            expect(internal.isPeriodInverted).toBe(true);
        });

        it('should be false for out-of-bounds date/time values, which still disable Apply', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);
            const start = adapter.today().set({ hour: 9, minute: 0, second: 0, millisecond: 0 });
            const end = start.plus({ hours: 3 });

            component.showPeriod();
            internal.formGroup.controls.start.setValue(start);
            internal.formGroup.controls.end.setValue(end);

            // what the datepicker / timepicker validators set for values outside the configured bounds
            for (const errors of [
                { kbqDatepickerMax: { max: start, actual: end } },
                { kbqTimepickerHigherThenMax: { max: start, actual: end } },
                { kbqTimepickerLowerThenMin: { min: end, actual: start } }
            ]) {
                internal.formGroup.controls.end.setErrors(errors);

                // the period reads correctly (start before end), so the "start after end" hint stays hidden
                expect(internal.isPeriodInverted).toBe(false);
                expect(component.disabled).toBe(true);
            }
        });
    });

    describe('date selection handlers', () => {
        beforeEach(() => {
            setupSinglePipe({ value: null });
        });

        it('should update start and end controls', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);
            const start = adapter.today().minus({ days: 2 }).set({ hour: 10, minute: 0, second: 0, millisecond: 0 });
            const end = adapter.today().set({ hour: 19, minute: 0, second: 0, millisecond: 0 });

            component.showPeriod();
            component.onSelectStartDate(start);
            component.onSelectEndDate(end);

            expect(internal.formGroup.controls.start.value).toBe(start);
            expect(internal.formGroup.controls.end.value).toBe(end);
        });
    });

    describe('calendar visibility handlers', () => {
        beforeEach(() => {
            setupSinglePipe({ value: null });
        });

        it('should toggle calendars on focus and hide both on request', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);
            const updatePosition = vi.fn();

            internal.popover = () => ({ updatePosition });

            component.onFocusStartInput();

            expect(internal.showStartCalendar()).toBe(true);
            expect(internal.showEndCalendar()).toBe(false);
            expect(updatePosition).toHaveBeenCalledWith(true);

            component.onFocusEndInput();

            expect(internal.showStartCalendar()).toBe(false);
            expect(internal.showEndCalendar()).toBe(true);

            component.hideCalendars();

            expect(internal.showStartCalendar()).toBe(false);
            expect(internal.showEndCalendar()).toBe(false);
        });

        // jsdom moves no focus, so these check that the calendar is hidden within the keydown, before a browser
        // would move the focus — hence no `fixture.detectChanges()` after it.
        describe('leaving a date input', () => {
            const openPeriod = async () => {
                const component = getPipeComponent();
                const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

                component.open();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                component.showPeriod();
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();

                const [startInput, endInput] = Array.from(
                    overlayContainer.querySelectorAll<HTMLInputElement>('input.kbq-datepicker')
                );
                const [start, end] = Array.from(overlayContainer.querySelectorAll('kbq-calendar'));

                return { component, startInput, endInput, start, end };
            };

            it('should hide the calendar within the Tab keydown', async () => {
                vi.useFakeTimers();

                const { component, startInput, endInput, start, end } = await openPeriod();

                component.onFocusStartInput();
                fixture.detectChanges();
                dispatchKeyboardEvent(startInput, 'keydown', TAB, undefined, 'Tab');

                expect(start.classList).toContain('kbq-calendar_hidden');

                component.onFocusEndInput();
                fixture.detectChanges();
                dispatchKeyboardEvent(endInput, 'keydown', TAB, undefined, 'Tab');

                expect(end.classList).toContain('kbq-calendar_hidden');
            });

            it('should hide the calendar within the Shift+Tab keydown', async () => {
                vi.useFakeTimers();

                const { component, startInput, start } = await openPeriod();

                component.onFocusStartInput();
                fixture.detectChanges();
                startInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));

                expect(start.classList).toContain('kbq-calendar_hidden');
            });
        });
    });

    describe('onKeydown', () => {
        beforeEach(() => {
            setupSinglePipe({ value: null });
        });

        const showPeriod = () => {
            const component = getPipeComponent();

            asInternal(component).popover = () => ({ updatePosition: vi.fn() });
            component.showPeriod();

            return component;
        };

        it('should apply period on Ctrl+Enter and prevent default', () => {
            const component = showPeriod();
            const applySpy = vi.spyOn(component, 'onApplyPeriod').mockImplementation(() => {});
            const event = { ctrlKey: true, metaKey: false, keyCode: 13, preventDefault: vi.fn() } as any;

            component.onKeydown(event);

            expect(applySpy).toHaveBeenCalled();
            expect(event.preventDefault).toHaveBeenCalled();
        });

        it('should not apply on Ctrl+Enter while Apply is disabled', () => {
            const component = showPeriod();
            const applySpy = vi.spyOn(component, 'onApplyPeriod');
            const event = { ctrlKey: true, metaKey: false, keyCode: 13, preventDefault: vi.fn() } as any;

            // A cleared field: applying it would call `toISO()` on null.
            asInternal(component).formGroup.controls.start.setValue(null);

            expect(component.disabled).toBe(true);

            component.onKeydown(event);

            expect(applySpy).not.toHaveBeenCalled();
            expect(event.preventDefault).toHaveBeenCalled();
        });

        it('should apply period on Meta+Enter and prevent default', () => {
            const component = showPeriod();
            const applySpy = vi.spyOn(component, 'onApplyPeriod').mockImplementation(() => {});
            const event = { ctrlKey: false, metaKey: true, keyCode: 13, preventDefault: vi.fn() } as any;

            component.onKeydown(event);

            expect(applySpy).toHaveBeenCalled();
            expect(event.preventDefault).toHaveBeenCalled();
        });

        it('should prevent default on Enter without modifiers', () => {
            const component = getPipeComponent();
            const event = { ctrlKey: false, metaKey: false, keyCode: 13, preventDefault: vi.fn() } as any;

            component.onKeydown(event);

            expect(event.preventDefault).toHaveBeenCalled();
        });
    });

    describe('ngAfterViewInit / visibleChange', () => {
        beforeEach(() => {
            setupSinglePipe({ value: PRESET_VALUES[0] });
        });

        it('should emit onClosePipe when popover closes', () => {
            const component = getPipeComponent();
            const filterBar = getFilterBar();
            const spy = vi.fn();

            filterBar.onClosePipe.subscribe(spy);
            component.popover().visibleChange.emit(false);

            expect(spy).toHaveBeenCalledWith(component.data);
        });

        it('should focus the period list when the popover opens so Enter can pick a preset', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const focus = vi.fn();

            asInternal(component).isListMode.set(true);
            asInternal(component).listSelection = () => ({ focus });

            component.popover().visibleChange.emit(true);
            await vi.runOnlyPendingTimersAsync();

            expect(asInternal(component).isListMode()).toBe(true);
            expect(focus).toHaveBeenCalled();
        });

        it('should go back to the list when the popover closes', () => {
            const component = getPipeComponent();

            asInternal(component).isListMode.set(false);
            component.popover().visibleChange.emit(false);

            expect(asInternal(component).isListMode()).toBe(true);
        });

        it('should move on to the period when a template update takes the presets away from the open list', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            component.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(overlayContainer.querySelector('kbq-list-option')).not.toBeNull();

            fixture.componentInstance.pipeTemplates = [{ ...fixture.componentInstance.pipeTemplates[0], values: [] }];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            expect(asInternal(component).isListMode()).toBe(false);
            expect(overlayContainer.querySelector('.kbq-date-period')).not.toBeNull();
        });
    });

    describe('preset list', () => {
        beforeEach(() => {
            setupSinglePipe({ value: PRESET_VALUES[0] });
        });

        it('should not warn NG0956 when a template update recreates the presets', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            component.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

            try {
                fixture.componentInstance.pipeTemplates = [
                    {
                        ...fixture.componentInstance.pipeTemplates[0],
                        values: PRESET_VALUES.map((preset) => ({ ...preset }))
                    }
                ];
                fixture.detectChanges();
                await vi.runOnlyPendingTimersAsync();
                fixture.detectChanges();

                expect(warn.mock.calls.some(([message]) => String(message).startsWith('NG0956'))).toBe(false);

                const rows = Array.from(overlayContainer.querySelectorAll<HTMLElement>('kbq-list-option'), (option) =>
                    option.textContent?.trim()
                );

                expect(rows).toEqual([
                    component.localeConfiguration().datePipe.customPeriod,
                    ...PRESET_VALUES.map((preset) => preset.name)
                ]);
            } finally {
                warn.mockRestore();
            }
        });
    });

    describe('without values', () => {
        const setupWithoutValues = (value: unknown = null) => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value })]);
            fixture.detectChanges();
        };

        const openPopover = async () => {
            getPipeComponent().open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
        };

        const START_DATE_INPUT = '.kbq-date-period__date input[formcontrolname="start"]';

        it('should open straight on the custom period, without the list and the back button', async () => {
            vi.useFakeTimers();
            setupWithoutValues();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            await openPopover();

            expect(asInternal(component).isListMode()).toBe(false);
            expect(overlayContainer.querySelector('.kbq-date-period')).not.toBeNull();
            expect(overlayContainer.querySelector('kbq-list-option')).toBeNull();
            expect(overlayContainer.querySelector('.kbq-date-period__header')).toBeNull();
        });

        it('should focus the start date input with the current modality, which opens its calendar', async () => {
            vi.useFakeTimers();
            setupWithoutValues();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();
            const focusViaSpy = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');

            setInputModality('mouse');

            await openPopover();

            const startInput = overlayContainer.querySelector(START_DATE_INPUT);

            expect(focusViaSpy).toHaveBeenCalledWith(expect.objectContaining({ nativeElement: startInput }), 'mouse');
            expect(document.activeElement).toBe(startInput);
            expect(asInternal(component).showStartCalendar()).toBe(true);
        });

        it('should leave the start date input unfocused after a tap, so no on-screen keyboard comes up', async () => {
            vi.useFakeTimers();
            setupWithoutValues();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            Object.defineProperty(component, 'currentFocusOrigin', { get: () => 'touch' });

            await openPopover();

            expect(overlayContainer.querySelector('.kbq-date-period')).not.toBeNull();
            expect(document.activeElement).not.toBe(overlayContainer.querySelector(START_DATE_INPUT));
            expect(asInternal(component).showStartCalendar()).toBe(false);
        });

        it('should name the panel after the pipe and each input after its label', async () => {
            vi.useFakeTimers();
            setupWithoutValues();

            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            await openPopover();

            const panel = overlayContainer.querySelector('.kbq-popover')!;
            const labelOf = (input: Element) =>
                overlayContainer.querySelector(`#${input.getAttribute('aria-labelledby')}`)?.textContent?.trim();
            const inputs = Array.from(overlayContainer.querySelectorAll('.kbq-date-period input'));

            expect(panel.getAttribute('role')).toBe('dialog');
            expect(panel.getAttribute('aria-label')).toBe('test');
            expect(inputs.map(labelOf)).toEqual(['с', 'с', 'по', 'по']);
        });

        it('should open on the default period for a value it cannot resolve as a range or a preset', async () => {
            vi.useFakeTimers();

            for (const value of [
                { start: adapter.today().minus({ days: 3 }), end: adapter.today() },
                { start: adapter.today().toISO(), end: null }
            ]) {
                setupWithoutValues(value);

                const component = getPipeComponent();

                await openPopover();

                const { start, end } = asInternal(component).formGroup.controls;

                expect(adapter.sameDate(start.value, component.defaultStart)).toBe(true);
                expect(adapter.sameDate(end.value, component.defaultEnd)).toBe(true);
            }
        });
    });

    describe('onClear', () => {
        beforeEach(() => {
            setupSinglePipe({ value: PRESET_VALUES[0] });
        });

        it('should set value to null', () => {
            const component = getPipeComponent();

            component.onClear();

            expect(component.data.value).toBeNull();
        });

        it('should emit onClearPipe and onChangePipe', () => {
            const component = getPipeComponent();
            const filterBar = getFilterBar();
            const clearSpy = vi.fn();
            const changeSpy = vi.fn();

            filterBar.onClearPipe.subscribe(clearSpy);
            filterBar.onChangePipe.subscribe(changeSpy);

            component.onClear();

            expect(clearSpy).toHaveBeenCalledWith(component.data);
            expect(changeSpy).toHaveBeenCalledWith(component.data);
        });
    });

    describe('icon projection', () => {
        beforeEach(() => {
            setupSinglePipe({ value: null });
        });

        it('should render chevron icon inside list text, not in leading icon slot', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            component.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const customPeriodOption = overlayContainer.querySelector('kbq-list-option')!;
            const listText = customPeriodOption.querySelector('.kbq-list-text');
            const icon = customPeriodOption.querySelector('i[kbq-icon]');

            expect(listText?.contains(icon)).toBe(true);
        });
    });

    describe('min / max bounds', () => {
        const setupWithBounds = (bounds: Partial<KbqPipeTemplate>): KbqPipeDatetimeComponent<DateTime> => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    ...bounds
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: null })]);
            fixture.detectChanges();

            return getPipeComponent();
        };

        it('should keep the full instant (single absolute window)', () => {
            const min = adapter.today().minus({ days: 5 }).set({ hour: 9, minute: 30, second: 15, millisecond: 500 });
            const max = adapter.today().plus({ days: 5 }).set({ hour: 18, minute: 45, second: 15, millisecond: 500 });

            const internal = asInternal(setupWithBounds({ minDateTime: min.toISO(), maxDateTime: max.toISO() }));

            expect(adapter.compareDateTime(internal.min, min)).toBe(0);
            expect(adapter.compareDateTime(internal.max, max)).toBe(0);
        });

        it('should accept a DateTime object, not only an ISO string', () => {
            const min = adapter.today().minus({ days: 2 }).set({ hour: 8, minute: 0, second: 0, millisecond: 0 });

            const internal = asInternal(setupWithBounds({ minDateTime: min }));

            expect(adapter.compareDateTime(internal.min, min)).toBe(0);
        });

        it('should leave bounds undefined when not configured', () => {
            const internal = asInternal(setupWithBounds({}));

            expect(internal.min).toBeUndefined();
            expect(internal.max).toBeUndefined();
        });

        it('startMax should fall back to the end value when max is unset', () => {
            const component = setupWithBounds({});

            component.showPeriod();

            const internal = asInternal(component);

            expect(internal.startMax).toBe(internal.formGroup.controls.end.value);
        });

        it('startMax should clamp to max, and end itself is already clamped there', () => {
            const max = adapter.today().minus({ days: 1 }).set({ hour: 12, minute: 0, second: 0, millisecond: 0 });
            const component = setupWithBounds({ maxDateTime: max.toISO() });

            component.showPeriod();

            const internal = asInternal(component);

            // default end (today end-of-day) is now clamped to max by defaultEnd, so both land on max.
            expect(adapter.compareDateTime(internal.formGroup.controls.end.value, max)).toBe(0);
            expect(adapter.compareDateTime(internal.startMax, max)).toBe(0);
        });

        it('should update bounds when pipeTemplates change while the pipe is already constructed', () => {
            const component = setupWithBounds({});

            expect(asInternal(component).min).toBeUndefined();

            const newMin = adapter.today().minus({ days: 10 });

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    minDateTime: newMin.toISO()
                }
            ];
            fixture.detectChanges();

            expect(adapter.compareDateTime(asInternal(component).min, newMin)).toBe(0);
        });

        it('should bind each pipe instance to its own template bounds', () => {
            const OTHER_ID = 'OtherDatetime';
            const minA = adapter.today().minus({ days: 5 });
            const minB = adapter.today().minus({ days: 50 });

            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    minDateTime: minA.toISO()
                },
                {
                    name: 'Other datetime',
                    id: OTHER_ID,
                    type: KbqPipeTypes.Datetime,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    minDateTime: minB.toISO()
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ value: null }),
                createPipe({ id: OTHER_ID, value: null })
            ]);
            fixture.detectChanges();

            expect(adapter.compareDateTime(asInternal(getPipeComponent(0)).min, minA)).toBe(0);
            expect(adapter.compareDateTime(asInternal(getPipeComponent(1)).min, minB)).toBe(0);
        });

        it('should treat an unparseable minDateTime/maxDateTime as no bound', () => {
            const internal = asInternal(
                setupWithBounds({ minDateTime: 'not-a-real-date', maxDateTime: 'also-not-a-real-date' })
            );

            expect(internal.min).toBeUndefined();
            expect(internal.max).toBeUndefined();
        });

        it('should not source bounds from a same-id template of a different pipe type', () => {
            const internal = asInternal(
                setupWithBounds({
                    type: KbqPipeTypes.Date,
                    minDateTime: adapter.today().minus({ days: 1 }).toISO()
                })
            );

            expect(internal.min).toBeUndefined();
        });
    });

    describe('min / max interval', () => {
        const setupWithInterval = (template: Partial<KbqPipeTemplate>): KbqPipeDatetimeComponent<DateTime> => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    ...template
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: null })]);
            fixture.detectChanges();

            return getPipeComponent();
        };

        const setRange = (component: KbqPipeDatetimeComponent<DateTime>, start: DateTime, end: DateTime) => {
            const internal = asInternal(component);

            component.showPeriod();
            internal.formGroup.controls.start.setValue(start);
            internal.formGroup.controls.end.setValue(end);
        };

        it('should flag a period shorter than minInterval (sub-day) and disable Apply', () => {
            const component = setupWithInterval({ minInterval: { hours: 2 } });
            const start = adapter.today().set({ hour: 9, minute: 0, second: 0, millisecond: 0 });

            setRange(component, start, start.plus({ hours: 1 }));

            expect(asInternal(component).formGroup.errors?.kbqDateIntervalMin).toBeTruthy();
            expect(component.disabled).toBe(true);
        });

        it('should flag a period longer than maxInterval (sub-day) and disable Apply', () => {
            const component = setupWithInterval({ maxInterval: { hours: 12 } });
            const start = adapter.today().set({ hour: 9, minute: 0, second: 0, millisecond: 0 });

            setRange(component, start, start.plus({ hours: 13 }));

            expect(asInternal(component).formGroup.errors?.kbqDateIntervalMax).toBeTruthy();
            expect(component.disabled).toBe(true);
        });

        it('should accept a period within the interval bounds', () => {
            const component = setupWithInterval({ minInterval: { hours: 1 }, maxInterval: { days: 7 } });
            const start = adapter.today().set({ hour: 9, minute: 0, second: 0, millisecond: 0 });

            setRange(component, start, start.plus({ hours: 5 }));

            expect(asInternal(component).formGroup.errors).toBeNull();
            expect(component.disabled).toBe(false);
        });

        it('should impose no interval constraint when unset', () => {
            const component = setupWithInterval({});
            const start = adapter.today().set({ hour: 9, minute: 0, second: 0, millisecond: 0 });

            setRange(component, start, start.plus({ hours: 1 }));

            expect(asInternal(component).formGroup.errors).toBeNull();
            expect(component.disabled).toBe(false);
        });

        it('should extend the default end to satisfy minInterval when the pipe has no stored value', () => {
            const component = setupWithInterval({ minInterval: { days: 2 } });

            // Read both sides of the pair from the same showPeriod()-seeded FormGroup (a single
            // computeDefaultRange() call), not from two independent defaultStart/defaultEnd getter reads,
            // which each resolve their own `today()` and can differ by a stray millisecond under load.
            component.showPeriod();
            const { start, end } = asInternal(component).formGroup.controls;

            expect(adapter.compareDateTime(end.value, start.value.plus({ days: 2 }))).toBe(0);
        });

        it('should shrink the default end to satisfy maxInterval when the pipe has no stored value', () => {
            const component = setupWithInterval({ maxInterval: { hours: 12 } });

            component.showPeriod();
            const { start, end } = asInternal(component).formGroup.controls;

            expect(adapter.compareDateTime(end.value, start.value.plus({ hours: 12 }))).toBe(0);
        });

        it('should pull the default start back when [min, max] alone cannot fit minInterval', () => {
            // Fixed offset from midnight (not wall-clock "now") so the scenario is deterministic: this
            // reproduces the shipped docs example (minDateTime/maxDateTime + minInterval on the same
            // template), where `max` can land soon after local midnight.
            const maxDateTime = adapter.today().startOf('day').plus({ minutes: 30 });
            const component = setupWithInterval({
                minDateTime: adapter.today().minus({ days: 7 }).toISO(),
                maxDateTime: maxDateTime.toISO(),
                minInterval: { hours: 1 }
            });
            const internal = asInternal(component);

            component.showPeriod();
            const { start, end } = internal.formGroup.controls;

            expect(adapter.compareDateTime(end.value, internal.max)).toBe(0);
            expect(adapter.compareDateTime(start.value, end.value.minus({ hours: 1 }))).toBe(0);
        });

        it('should treat a malformed minInterval/maxInterval object as no constraint instead of crashing', () => {
            const component = setupWithInterval({ minInterval: { days: true } as any, maxInterval: 'P1D' as any });
            const internal = asInternal(component);

            expect(internal.minInterval).toBeUndefined();
            expect(internal.maxInterval).toBeUndefined();
            expect(() => component.defaultEnd).not.toThrow();
        });

        it('should treat a bare number as no constraint, not silently as milliseconds', () => {
            const component = setupWithInterval({ minInterval: 5 as any });

            expect(asInternal(component).minInterval).toBeUndefined();
        });

        it('should re-validate an already-open editor when minInterval changes live', () => {
            const component = setupWithInterval({});
            const internal = asInternal(component);

            component.showPeriod();

            const start = adapter.today().set({ hour: 9, minute: 0, second: 0, millisecond: 0 });

            internal.formGroup.controls.start.setValue(start);
            internal.formGroup.controls.end.setValue(start.plus({ hours: 3 }));

            expect(internal.formGroup.errors).toBeNull();

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    minInterval: { hours: 5 }
                }
            ];
            fixture.detectChanges();

            expect(internal.formGroup.errors?.kbqDateIntervalMin).toBeTruthy();
        });

        it('should interpolate the locale-formatted minInterval into the hint, passing the matching units', () => {
            const component = setupWithInterval({ minInterval: { hours: 2 } });
            const spy = vi.spyOn(asInternal(component).formatter, 'durationLong').mockReturnValue('SENTINEL');

            const hint = component.minIntervalErrorHint;

            expect(spy).toHaveBeenCalledWith(expect.anything(), expect.anything(), ['hours']);
            expect(hint).toContain('SENTINEL');
            expect(hint).not.toContain('{{ value }}');
        });

        it('should interpolate the locale-formatted maxInterval into the hint, passing the matching units', () => {
            const component = setupWithInterval({ maxInterval: { days: 7 } });
            const spy = vi.spyOn(asInternal(component).formatter, 'durationLong').mockReturnValue('SENTINEL');

            const hint = component.maxIntervalErrorHint;

            expect(spy).toHaveBeenCalledWith(expect.anything(), expect.anything(), ['days']);
            expect(hint).toContain('SENTINEL');
            expect(hint).not.toContain('{{ value }}');
        });

        it('should pass the "months" unit for a { months: N } interval, as used by the docs example', () => {
            const component = setupWithInterval({ maxInterval: { months: 3 } });
            const spy = vi.spyOn(asInternal(component).formatter, 'durationLong').mockReturnValue('SENTINEL');

            void component.maxIntervalErrorHint;

            expect(spy).toHaveBeenCalledWith(expect.anything(), expect.anything(), ['months']);
        });

        it('should pass the "weeks" unit for a { weeks: N } interval', () => {
            const component = setupWithInterval({ minInterval: { weeks: 2 } });
            const spy = vi.spyOn(asInternal(component).formatter, 'durationLong').mockReturnValue('SENTINEL');

            void component.minIntervalErrorHint;

            expect(spy).toHaveBeenCalledWith(expect.anything(), expect.anything(), ['weeks']);
        });

        it('should pass all matching units for a multi-unit interval', () => {
            const component = setupWithInterval({ minInterval: { days: 1, hours: 12 } });
            const spy = vi.spyOn(asInternal(component).formatter, 'durationLong').mockReturnValue('SENTINEL');

            void component.minIntervalErrorHint;

            expect(spy).toHaveBeenCalledWith(expect.anything(), expect.anything(), ['days', 'hours']);
        });
    });

    describe('interval hint rendering', () => {
        it('should render the interpolated minInterval hint text in the popover', async () => {
            vi.useFakeTimers();

            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    minInterval: { hours: 5 }
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: null })]);
            fixture.detectChanges();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            component.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            const internal = asInternal(component);

            component.showPeriod();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const start = adapter.today().set({ hour: 9, minute: 0, second: 0, millisecond: 0 });

            internal.formGroup.controls.start.setValue(start);
            internal.formGroup.controls.end.setValue(start.plus({ hours: 2 }));
            fixture.detectChanges();

            const hint = overlayContainer.querySelector('.kbq-date-period__hint');

            expect(hint?.textContent?.trim()).toBe(component.minIntervalErrorHint);
            expect(hint?.classList.contains('kbq-hint_compact')).toBe(true);
        });
    });

    describe('name resolution', () => {
        const keyedPresets = [{ name: 'Last day', nameKey: 'filters.lastDay', start: { days: -1 }, end: null }];

        beforeEach(() => {
            translations.set({ 'filters.lastDay': 'Last day' });

            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        const pipe = (): KbqPipeDatetimeComponent<DateTime> => getPipeComponent();

        it('should resolve preset names and update without changing the value or emitting events', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: keyedPresets,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: keyedPresets[0] })]);
            fixture.detectChanges();

            const component = pipe();

            expect(asInternal(component).presetName(keyedPresets[0])).toBe('Last day');

            const original = component.data.value;
            const filterChange = vi.fn();

            getFilterBar().filter.subscribe(filterChange);
            filterChange.mockClear();

            translations.set({ 'filters.lastDay': 'Последний день' });
            fixture.detectChanges();

            expect(asInternal(component).presetName(keyedPresets[0])).toBe('Последний день');
            expect(component.data.value).toBe(original);
            expect(filterChange).not.toHaveBeenCalled();
        });

        it('should keep the stored fallback for unkeyed presets without invoking the resolver', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: [{ name: 'Last day', start: { days: -1 }, end: null }],
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([
                createPipe({ value: { name: 'Last day', start: { days: -1 }, end: null } })
            ]);
            fixture.detectChanges();

            const component = pipe();

            expect(asInternal(component).presetName(component.data.value)).toBe('Last day');
            expect(resolver).not.toHaveBeenCalled();
        });

        it('should keep the stored fallback for duplicate-name presets', () => {
            const duplicates = [
                { name: 'Last day', nameKey: 'filters.lastDay', start: { days: -1 }, end: null },
                { name: 'Last day', nameKey: 'filters.lastDay', start: { days: -2 }, end: null }
            ];

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: duplicates,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            const legacy = { name: 'Last day', start: { days: -1 }, end: null };

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: legacy })]);
            fixture.detectChanges();

            expect(asInternal(pipe()).presetName(legacy)).toBe('Last day');
        });

        it('should keep the stored fallback for a zero-name match', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: keyedPresets,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            const legacy = { name: 'Today', start: { days: 0 }, end: null };

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: legacy })]);
            fixture.detectChanges();

            expect(asInternal(pipe()).presetName(legacy)).toBe('Today');
        });

        it('should translate a keyed preset absent from current values', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: [],
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            const keyed = keyedPresets[0];

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: keyed })]);
            fixture.detectChanges();

            expect(asInternal(pipe()).presetName(keyed)).toBe('Last day');
        });

        it('should not resolve a custom range through the preset resolver', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: keyedPresets,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            const range = { start: '2025-10-01T00:00:00.000Z', end: '2025-10-02T00:00:00.000Z' };

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: range })]);
            fixture.detectChanges();

            expect(asInternal(pipe()).formattedValue).toBeTruthy();
            expect(resolver).not.toHaveBeenCalledWith(expect.objectContaining({ kind: 'date-preset' }));
        });

        it('should keep the pipe non-empty when the resolver returns an empty name', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: keyedPresets,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: keyedPresets[0] })]);
            fixture.detectChanges();

            resolver.mockReturnValueOnce('');

            expect(pipe().isEmpty).toBe(false);
        });

        it('should render the resolved name in the trigger', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Datetime',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Datetime,
                    values: keyedPresets,
                    cleanable: false,
                    removable: false,
                    disabled: false
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: keyedPresets[0] })]);
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('.kbq-pipe__value').textContent.trim()).toBe('Last day');

            translations.set({ 'filters.lastDay': 'Последний день' });
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('.kbq-pipe__value').textContent.trim()).toBe('Последний день');
        });
    });
});
