import { type FocusOrigin, InputModalityDetector } from '@angular/cdk/a11y';
import { ENTER, ESCAPE } from '@angular/cdk/keycodes';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    forwardRef,
    inject,
    input,
    signal,
    untracked,
    viewChild,
    viewChildren,
    ViewEncapsulation
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ErrorStateMatcher } from '@koobiq/components/core';
import { KbqLocaleOverridesDirective } from '@koobiq/components/core';
import { KbqFormFieldControl, KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqInputModule, KbqNumberInput } from '@koobiq/components/input';
import { KbqSlider } from './slider';
import type { KbqSliderCommit, KbqSliderSelection, KbqSliderValue } from './slider.types';
import { KbqSliderBase } from './slider-base';
import { sliderAdd, sliderEqual, sliderLargeStepMultiplier, sliderMove, sliderSnap, sliderStops } from './slider-value';

type SliderDraft = { value: KbqSliderValue; formValue: KbqSliderValue | null };

/** Numeric input and slider sharing a single value or range. */
@Component({
    selector: 'kbq-input-slider',
    imports: [FormsModule, KbqInputModule, KbqFormFieldModule, KbqSlider],
    templateUrl: './input-slider.html',
    styleUrl: './input-slider.scss',
    providers: [{ provide: KbqFormFieldControl, useExisting: forwardRef(() => KbqInputSlider) }],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-input-slider',
        '[attr.id]': 'id()',
        '[class.kbq-disabled]': 'disabled()',
        '[class.kbq-invalid]': 'errorState()'
    },
    hostDirectives: [{ directive: KbqLocaleOverridesDirective, inputs: ['kbqLocaleOverrides: localeOverrides'] }],
    exportAs: 'kbqInputSlider'
})
export class KbqInputSlider<T extends KbqSliderValue = KbqSliderValue>
    extends KbqSliderBase<T>
    implements KbqFormFieldControl<KbqSliderSelection<T>>
{
    private readonly modality = inject(InputModalityDetector);

    /** Unit displayed after each numeric value. */
    readonly unit = input(this.options.unit);

    /** Shows stepper buttons for a single value. Defaults to `true`. */
    readonly showStepper = input<boolean, boolean | string | null | undefined>(this.options.showStepper, {
        transform: booleanAttribute
    });

    private readonly slider = viewChild(KbqSlider);
    private readonly inputs = viewChildren(KbqNumberInput);

    /** @docs-private */
    readonly controlType = 'input-slider';
    protected readonly bigStep = computed(
        () => sliderLargeStepMultiplier(this.options.largeStepMultiplier) * this.bounds().step
    );
    protected readonly drafts = signal<(number | null)[]>([0]);

    protected readonly formatValue = (value: number): string =>
        this.unit() && this.displayWith() === this.defaultFormat
            ? `${value} ${this.unit()}`
            : this.displayWith()(value);

    protected readonly stepValue = (value: number, delta: number): number => {
        const settings = this.settings();
        const current = sliderSnap(value, settings);

        if (settings.step !== null) return sliderAdd(current, delta);
        const stops = sliderStops(settings);
        const index = Math.max(0, Math.min(stops.length - 1, stops.indexOf(current) + delta));

        return stops[index] ?? current;
    };
    protected readonly numberErrorMatcher: ErrorStateMatcher = { isErrorState: () => this.errorState() };
    private editingIndex: number | null = null;
    private editStart: SliderDraft | null = null;

    constructor() {
        super();
        effect(() => this.syncDrafts(this.values()));
    }

    private syncDrafts(values: readonly number[]): void {
        untracked(() =>
            this.drafts.update((drafts) =>
                values.map((value, index) =>
                    index === this.editingIndex && this.editStart !== null ? (drafts[index] ?? null) : value
                )
            )
        );
    }

    /** Focuses the first numeric input. */
    override focus(options?: FocusOptions): void {
        this.focusEditor(0, this.modality.mostRecentModality ?? 'program', options);
    }

    private focusEditor(index: number, origin: FocusOrigin, options?: FocusOptions): void {
        const editor = this.inputs()[index];

        if (editor) this.focusMonitor.focusVia(editor.nativeElement, origin, options);
    }

    /** @docs-private */
    onContainerClick(event: MouseEvent): void {
        if (!this.element.nativeElement.contains(event.target as Node)) this.focus();
    }

    protected beginEdit(index: number): void {
        this.editingIndex = index;
    }

    protected startDraft(): KbqSliderValue {
        return (this.editStart ??= { value: this.value(), formValue: this.formValue }).value;
    }

    protected edit(value: number | null, index: number): void {
        const start = this.startDraft();

        this.drafts.update((drafts) => drafts.map((draft, i) => (i === index ? value : draft)));
        if (value === null || !Number.isFinite(value) || this.readonly() || this.disabled()) return;
        const result = sliderMove(start, index, value, this.settings(), this.thumbCollisionBehavior());

        // Keep a crossing draft in its original field until the user finishes editing.
        if (result.index === index) this.changeValue(result.value);
    }

    protected finishEdit(index: number): number {
        if (this.editingIndex === null && this.editStart === null) return index;
        const start = this.editStart;

        const typed = this.inputs()[index]?.valueAsNumber;

        const result =
            start !== null && typed != null && Number.isFinite(typed) && !this.disabled() && !this.readonly()
                ? sliderMove(start.value, index, typed, this.settings(), this.thumbCollisionBehavior())
                : null;

        if (result) {
            this.changeValue(result.value);

            // Moving focus to a thumb ends the draft inside pointerdown, before the value binding renders.
            const slider = this.slider();

            if (slider && !sliderEqual(slider.value(), this.value())) slider.writeValue(this.value());
        }

        this.editStart = null;
        this.editingIndex = null;
        this.drafts.set([...this.values()]);
        this.refreshInput(index);
        if (start !== null && (result || !sliderEqual(start.value, this.value())))
            this.commitValue(start.formValue, 'input');

        return result?.index ?? index;
    }

    protected commitEditor(index: number, origin: FocusOrigin = this.modality.mostRecentModality ?? 'program'): void {
        const active = this.finishEdit(index);

        if (active === index) this.beginEdit(index);
        else this.focusEditor(active, origin);
    }

    protected onEditorKey(event: KeyboardEvent, index: number): void {
        if (event.keyCode === ENTER) {
            this.commitEditor(index, 'keyboard');

            return;
        }

        if (event.keyCode !== ESCAPE || this.editStart === null) return;
        event.preventDefault();
        this.restoreSelection(this.editStart.formValue);
        this.editStart = null;
        this.drafts.set([...this.values()]);
        this.refreshInput(index);
    }

    override writeValue(value: KbqSliderValue | null): void {
        super.writeValue(value);
        this.slider()?.writeValue(this.value());
        this.editStart = null;
        this.drafts.set([...this.values()]);
        this.inputs().forEach((_, index) => this.refreshInput(index));
    }

    protected onSliderValue(value: KbqSliderValue): void {
        this.changeValue(value, true);
        this.drafts.set([...this.values()]);
        this.editStart = null;

        if (this.editingIndex !== null) this.refreshInput(this.editingIndex);
    }

    private refreshInput(index: number): void {
        const input = this.inputs()[index];

        input?.setCommittedValue(this.thumbValue(index));
    }

    protected onSliderCommit(event: KbqSliderCommit): void {
        // The inner slider receives the same selection as its host.
        this.valueCommit.emit(event as KbqSliderCommit<T>);
    }

    protected override finishInteraction(): void {
        // FocusMonitor observes blur in capture, before the editor commits its draft.
        if (this.editingIndex !== null) this.finishEdit(this.editingIndex);
    }
}
