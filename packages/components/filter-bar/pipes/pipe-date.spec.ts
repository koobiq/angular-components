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
import { KbqPipeDateComponent } from './pipe-date';
import { registerPipeStatesTests, setInputModality, stubReturnButton } from './pipe-states.spec-helper';

const PIPE_TEMPLATE_ID = 'TestDate';

const PRESET_VALUES = [
    { name: 'Last day', start: { days: -1 }, end: null },
    { name: 'Last 7 days', start: { days: -7 }, end: null }
];

const createPipe = (overrides: Partial<KbqPipe>): KbqPipe => ({
    name: 'test',
    id: PIPE_TEMPLATE_ID,
    type: KbqPipeTypes.Date,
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
            name: 'Date',
            id: PIPE_TEMPLATE_ID,
            type: KbqPipeTypes.Date,
            values: PRESET_VALUES,
            cleanable: false,
            removable: false,
            disabled: false
        }
    ];
}

describe('KbqPipeDateComponent', () => {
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

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [KbqFilterBarModule, KbqLuxonDateModule, TestComponent],
            providers: [
                { provide: LOCALE_ID, useValue: 'ru-RU' },
                DateFormatter,
                kbqFilterBarNameResolverProvider(resolver)
            ]
        })
            .overrideComponent(KbqPipeDateComponent, {
                set: {
                    providers: [{ provide: KbqBasePipe, useExisting: KbqPipeDateComponent }]
                }
            })
            .compileComponents();

        adapter = TestBed.inject(DateAdapter);
        // One "today" for the spec and the component: two reads apart in time fall on different days when a run
        // crosses midnight.
        const frozenToday = adapter.today();

        adapter.today = () => frozenToday;
    });

    afterEach(() => vi.useRealTimers());

    const getPipeComponent = (index: number = 0): KbqPipeDateComponent<DateTime> => {
        const pipes = fixture.debugElement.queryAll(By.css('kbq-pipe-date'));

        return pipes[index].componentInstance;
    };

    const getFilterBar = (): KbqFilterBar => filterBarDebugElement.componentInstance;

    const asInternal = (component: KbqPipeDateComponent<DateTime>) => component as any;

    const setupSinglePipe = (pipeOverrides: Partial<KbqPipe>) => {
        fixture = TestBed.createComponent(TestComponent);
        filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        fixture.componentInstance.activeFilter = createFilter([createPipe(pipeOverrides)]);
        fixture.detectChanges();
    };

    const createCustomRangeValue = () => {
        const start = adapter.today().minus({ days: 3 });
        const end = adapter.today();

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
        label: 'Date',
        pipeClass: 'kbq-pipe__date',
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
            const spy = vi.spyOn(asInternal(component).formatter, 'rangeShortDate').mockReturnValue('formatted range');

            expect(component.formattedValue).toBe('formatted range');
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

        it('should use today as defaults when pipe is empty', () => {
            const today = adapter.today();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: null })]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(adapter.sameDate(component.defaultStart, today)).toBe(true);
            expect(adapter.sameDate(component.defaultEnd, today.plus({ days: 1 }))).toBe(true);
        });

        it('should build defaults from relative preset value', () => {
            const today = adapter.today();

            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: PRESET_VALUES[0] })]);
            fixture.detectChanges();

            const component = getPipeComponent();

            expect(adapter.sameDate(component.defaultStart, today.plus(PRESET_VALUES[0].start))).toBe(true);
            expect(adapter.sameDate(component.defaultEnd, today)).toBe(true);
        });

        it('should clamp defaultEnd when the configured max is earlier than the raw default', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    maxDateTime: adapter.today().toISO()
                }
            ];
            fixture.componentInstance.activeFilter = createFilter([createPipe({ value: null })]);
            fixture.detectChanges();

            const component = getPipeComponent();
            const internal = asInternal(component);

            // raw default end is today + 1 day, which is after max (today, pinned to end of day) -> clamps to max
            expect(adapter.sameDate(component.defaultStart, adapter.today())).toBe(true);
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
            expect(adapter.sameDate(internal.formGroup.controls.start.value, component.defaultStart)).toBe(true);
            expect(adapter.sameDate(internal.formGroup.controls.end.value, component.defaultEnd)).toBe(true);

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

        /**
         * Mixed modality: the popover is reached from the keyboard but the preset is picked with the mouse.
         * The origin captured on the pipe host is still `'keyboard'` here — it goes stale the moment the
         * popover opens, since the popover content lives in the overlay container, outside the host, and
         * hiding it does not move focus back into the host either. Only the current input modality keeps
         * the focus ring off the trigger.
         */
        it('should restore the trigger with the mouse origin when a preset is picked with the mouse', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const focusMonitor = TestBed.inject(FocusMonitor);
            const trigger = fixture.debugElement.query(By.css('.kbq-pipe button')).nativeElement;

            setInputModality('keyboard');
            focusMonitor.focusVia(trigger, 'keyboard');
            await vi.runOnlyPendingTimersAsync();

            const focusViaSpy = vi.spyOn(focusMonitor, 'focusVia');

            asInternal(component).popover = () => ({ hide: vi.fn() });

            setInputModality('mouse');
            component.onSelect({ name: 'test', start: '', end: '' });
            await vi.runOnlyPendingTimersAsync();

            expect(focusViaSpy).toHaveBeenCalledWith(expect.any(HTMLButtonElement), 'mouse');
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
            const start = adapter.today().minus({ days: 5 });
            const end = adapter.today();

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
            const today = adapter.today();

            component.showPeriod();
            internal.formGroup.controls.start.setValue(today.plus({ days: 2 }));
            internal.formGroup.controls.end.setValue(today);

            expect(internal.isPeriodInverted).toBe(true);
        });

        it('should be false for an out-of-bounds value, which still disables Apply', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);
            const today = adapter.today();

            component.showPeriod();
            internal.formGroup.controls.start.setValue(today);
            internal.formGroup.controls.end.setValue(today.plus({ days: 1 }));
            // what the datepicker's own max validator sets for a value past the configured `max`
            internal.formGroup.controls.end.setErrors({
                kbqDatepickerMax: { max: today, actual: today.plus({ days: 1 }) }
            });

            // the period reads correctly (start before end), so the "start after end" hint must stay hidden
            expect(internal.isPeriodInverted).toBe(false);
            expect(component.disabled).toBe(true);
        });
    });

    describe('date selection handlers', () => {
        beforeEach(() => {
            setupSinglePipe({ value: null });
        });

        it('should update start and end controls', () => {
            const component = getPipeComponent();
            const internal = asInternal(component);
            const start = adapter.today().minus({ days: 2 });
            const end = adapter.today();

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

        it('should render the calendar of the focused input in the popover', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            component.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            component.showPeriod();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const [start, end] = Array.from(overlayContainer.querySelectorAll('kbq-calendar'));

            component.onFocusStartInput();
            fixture.detectChanges();

            expect(start.classList).not.toContain('kbq-calendar_hidden');
            expect(end.classList).toContain('kbq-calendar_hidden');

            component.hideCalendars();
            fixture.detectChanges();

            expect(start.classList).toContain('kbq-calendar_hidden');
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

        it('should move the selected preset to the row now carrying it when a template update reorders the presets', async () => {
            vi.useFakeTimers();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            component.open();
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();

            const selectedPresetNames = () =>
                Array.from(overlayContainer.querySelectorAll<HTMLElement>('kbq-list-option.kbq-selected')).map(
                    (option) => option.textContent?.trim()
                );

            expect(selectedPresetNames()).toEqual([PRESET_VALUES[0].name]);

            fixture.componentInstance.pipeTemplates = [
                {
                    ...fixture.componentInstance.pipeTemplates[0],
                    values: [...PRESET_VALUES].reverse().map((preset) => ({ ...preset }))
                }
            ];
            fixture.detectChanges();
            await vi.runOnlyPendingTimersAsync();
            fixture.detectChanges();

            expect(selectedPresetNames()).toEqual([PRESET_VALUES[0].name]);
        });
    });

    describe('without values', () => {
        const setupWithoutValues = (value: unknown = null) => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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

        it('should focus the start input with the current modality, which opens its calendar', async () => {
            vi.useFakeTimers();
            setupWithoutValues();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();
            const focusViaSpy = vi.spyOn(TestBed.inject(FocusMonitor), 'focusVia');

            setInputModality('keyboard');

            await openPopover();

            const startInput = overlayContainer.querySelector('input[formcontrolname="start"]');

            expect(focusViaSpy).toHaveBeenCalledWith(
                expect.objectContaining({ nativeElement: startInput }),
                'keyboard'
            );
            expect(document.activeElement).toBe(startInput);
            expect(asInternal(component).showStartCalendar()).toBe(true);
        });

        it('should leave the start input unfocused after a tap, so no on-screen keyboard comes up', async () => {
            vi.useFakeTimers();
            setupWithoutValues();

            const component = getPipeComponent();
            const overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

            Object.defineProperty(component, 'currentFocusOrigin', { get: () => 'touch' });

            await openPopover();

            expect(overlayContainer.querySelector('.kbq-date-period')).not.toBeNull();
            expect(document.activeElement).not.toBe(overlayContainer.querySelector('input[formcontrolname="start"]'));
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
            const [startInput, endInput] = Array.from(overlayContainer.querySelectorAll('input.kbq-datepicker'));

            expect(panel.getAttribute('role')).toBe('dialog');
            expect(panel.getAttribute('aria-label')).toBe('test');
            expect(labelOf(startInput)).toBe('с');
            expect(labelOf(endInput)).toBe('по');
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
        const setupWithBounds = (bounds: Partial<KbqPipeTemplate>): KbqPipeDateComponent<DateTime> => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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

        it('should pin bounds to day edges (the date pipe has no clock)', () => {
            const min = adapter.today().minus({ days: 5 }).set({ hour: 9, minute: 30, second: 15, millisecond: 500 });
            const max = adapter.today().plus({ days: 5 }).set({ hour: 18, minute: 45, second: 15, millisecond: 500 });

            const internal = asInternal(setupWithBounds({ minDateTime: min.toISO(), maxDateTime: max.toISO() }));

            expect(adapter.sameDate(internal.min, min)).toBe(true);
            expect([internal.min.hour, internal.min.minute, internal.min.second, internal.min.millisecond]).toEqual([
                0,
                0,
                0,
                0
            ]);

            expect(adapter.sameDate(internal.max, max)).toBe(true);
            expect([internal.max.hour, internal.max.minute, internal.max.second, internal.max.millisecond]).toEqual([
                23,
                59,
                59,
                999
            ]);
        });

        it('should accept a DateTime object, not only an ISO string', () => {
            const min = adapter.today().minus({ days: 2 });

            const internal = asInternal(setupWithBounds({ minDateTime: min }));

            expect(adapter.sameDate(internal.min, min)).toBe(true);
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
            const max = adapter.today().minus({ days: 1 });
            const component = setupWithBounds({ maxDateTime: max.toISO() });

            component.showPeriod();

            const internal = asInternal(component);

            // default end (today + 1 day) is now clamped to max by defaultEnd, so both land on max.
            expect(adapter.sameDate(internal.formGroup.controls.end.value, max)).toBe(true);
            expect(adapter.sameDate(internal.startMax, max)).toBe(true);
        });

        it('should update bounds when pipeTemplates change while the pipe is already constructed', () => {
            const component = setupWithBounds({});

            expect(asInternal(component).min).toBeUndefined();

            const newMin = adapter.today().minus({ days: 10 });

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    minDateTime: newMin.toISO()
                }
            ];
            fixture.detectChanges();

            expect(adapter.sameDate(asInternal(component).min, newMin)).toBe(true);
        });

        it('should bind each pipe instance to its own template bounds', () => {
            const OTHER_ID = 'OtherDate';
            const minA = adapter.today().minus({ days: 5 });
            const minB = adapter.today().minus({ days: 50 });

            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    minDateTime: minA.toISO()
                },
                {
                    name: 'Other date',
                    id: OTHER_ID,
                    type: KbqPipeTypes.Date,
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

            expect(adapter.sameDate(asInternal(getPipeComponent(0)).min, minA)).toBe(true);
            expect(adapter.sameDate(asInternal(getPipeComponent(1)).min, minB)).toBe(true);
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
                    type: KbqPipeTypes.Datetime,
                    minDateTime: adapter.today().minus({ days: 1 }).toISO()
                })
            );

            expect(internal.min).toBeUndefined();
        });
    });

    describe('min / max interval', () => {
        const setupWithInterval = (template: Partial<KbqPipeTemplate>): KbqPipeDateComponent<DateTime> => {
            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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

        const setRange = (component: KbqPipeDateComponent<DateTime>, start: DateTime, end: DateTime) => {
            const internal = asInternal(component);

            component.showPeriod();
            internal.formGroup.controls.start.setValue(start);
            internal.formGroup.controls.end.setValue(end);
        };

        it('should flag a period shorter than minInterval and disable Apply', () => {
            const component = setupWithInterval({ minInterval: { days: 7 } });
            const today = adapter.today();

            setRange(component, today, today.plus({ days: 3 }));

            expect(asInternal(component).formGroup.errors?.kbqDateIntervalMin).toBeTruthy();
            expect(component.disabled).toBe(true);
        });

        it('should flag a period longer than maxInterval and disable Apply', () => {
            const component = setupWithInterval({ maxInterval: { days: 30 } });
            const today = adapter.today();

            setRange(component, today, today.plus({ days: 45 }));

            expect(asInternal(component).formGroup.errors?.kbqDateIntervalMax).toBeTruthy();
            expect(component.disabled).toBe(true);
        });

        it('should accept a period within the interval bounds', () => {
            const component = setupWithInterval({ minInterval: { days: 3 }, maxInterval: { days: 30 } });
            const today = adapter.today();

            setRange(component, today, today.plus({ days: 10 }));

            expect(asInternal(component).formGroup.errors).toBeNull();
            expect(component.disabled).toBe(false);
        });

        it('should impose no interval constraint when unset', () => {
            const component = setupWithInterval({});
            const today = adapter.today();

            setRange(component, today, today.plus({ days: 1 }));

            expect(asInternal(component).formGroup.errors).toBeNull();
            expect(component.disabled).toBe(false);
        });

        it('should extend the default end to satisfy minInterval when the pipe has no stored value', () => {
            const component = setupWithInterval({ minInterval: { days: 7 } });
            const today = adapter.today();

            // Read both sides of the pair from the same showPeriod()-seeded FormGroup (a single
            // computeDefaultRange() call), not from two independent defaultStart/defaultEnd getter reads,
            // which each resolve their own `today()` and can differ by a stray millisecond under load.
            component.showPeriod();
            const internal = asInternal(component);
            const { start, end } = internal.formGroup.controls;

            expect(adapter.sameDate(start.value, today)).toBe(true);
            expect(adapter.compareDateTime(end.value, start.value.plus({ days: 7 }))).toBe(0);
        });

        it('should shrink the default end to satisfy maxInterval when the pipe has no stored value', () => {
            const component = setupWithInterval({ maxInterval: { hours: 12 } });

            component.showPeriod();
            const { start, end } = asInternal(component).formGroup.controls;

            expect(adapter.compareDateTime(end.value, start.value.plus({ hours: 12 }))).toBe(0);
        });

        it('should pull the default start back when [min, max] alone cannot fit minInterval', () => {
            const component = setupWithInterval({
                minDateTime: adapter.today().minus({ years: 1 }).toISO(),
                maxDateTime: adapter.today().toISO(),
                minInterval: { days: 7 }
            });
            const internal = asInternal(component);

            component.showPeriod();
            const { start, end } = internal.formGroup.controls;

            // max is pinned to end-of-day for the date pipe; default end clamps there, and default start
            // is pulled back (rather than left too close to end) so the span still satisfies minInterval.
            expect(adapter.compareDateTime(end.value, internal.max)).toBe(0);
            expect(adapter.compareDateTime(start.value, end.value.minus({ days: 7 }))).toBe(0);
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

            const today = adapter.today();

            internal.formGroup.controls.start.setValue(today);
            internal.formGroup.controls.end.setValue(today.plus({ days: 3 }));

            expect(internal.formGroup.errors).toBeNull();

            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    minInterval: { days: 7 }
                }
            ];
            fixture.detectChanges();

            expect(internal.formGroup.errors?.kbqDateIntervalMin).toBeTruthy();
        });

        it('should interpolate the locale-formatted minInterval into the hint, passing the matching units', () => {
            const component = setupWithInterval({ minInterval: { days: 7 } });
            const spy = vi.spyOn(asInternal(component).formatter, 'durationLong').mockReturnValue('SENTINEL');

            const hint = component.minIntervalErrorHint;

            expect(spy).toHaveBeenCalledWith(expect.anything(), expect.anything(), ['days']);
            expect(hint).toContain('SENTINEL');
            expect(hint).not.toContain('{{ value }}');
        });

        it('should interpolate the locale-formatted maxInterval into the hint, passing the matching units', () => {
            const component = setupWithInterval({ maxInterval: { days: 30 } });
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
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    minInterval: { days: 7 }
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

            const today = adapter.today();

            internal.formGroup.controls.start.setValue(today);
            internal.formGroup.controls.end.setValue(today.plus({ days: 2 }));
            fixture.detectChanges();

            const hint = overlayContainer.querySelector('.kbq-date-period__hint');

            expect(hint?.textContent?.trim()).toBe(component.minIntervalErrorHint);
            expect(hint?.classList.contains('kbq-hint_compact')).toBe(true);
        });

        it('should not show the "start after end" hint for a value that is merely out of bounds', async () => {
            vi.useFakeTimers();

            const maxDateTime = adapter.today();

            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
                    values: PRESET_VALUES,
                    cleanable: false,
                    removable: false,
                    disabled: false,
                    maxDateTime: maxDateTime.toISO()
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

            // a correctly ordered period whose end is pushed past the configured `max` — the real
            // datepicker max validator flags the control, but it is NOT an ordering problem
            const start = maxDateTime.startOf('day');

            internal.formGroup.controls.start.setValue(start);
            internal.formGroup.controls.end.setValue(maxDateTime.plus({ days: 5 }));
            fixture.detectChanges();

            expect(internal.formGroup.controls.end.invalid).toBe(true);
            expect(internal.isPeriodInverted).toBe(false);
            expect(overlayContainer.querySelector('.kbq-date-period__hint')).toBeNull();
            expect(component.disabled).toBe(true);
        });
    });

    describe('name resolution', () => {
        const keyedPresets = [{ name: 'Last day', nameKey: 'filters.lastDay', start: { days: -1 }, end: null }];

        beforeEach(() => {
            translations.set({ 'filters.lastDay': 'Last day' });

            fixture = TestBed.createComponent(TestComponent);
            filterBarDebugElement = fixture.debugElement.query(By.directive(KbqFilterBar));
        });

        const pipe = (): KbqPipeDateComponent<DateTime> => getPipeComponent();

        it('should resolve preset names and update without changing the value or emitting events', () => {
            fixture.componentInstance.pipeTemplates = [
                {
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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
                    name: 'Date',
                    id: PIPE_TEMPLATE_ID,
                    type: KbqPipeTypes.Date,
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
