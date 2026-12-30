import { DOCUMENT } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    inject,
    output,
    type OutputEmitterRef,
    type Signal,
    ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { concatMap, fromEvent, interval, Subject, take, takeUntil, timer } from 'rxjs';
import { KbqIconModule } from '@koobiq/components/icon';
import { KBQ_FORM_FIELD } from './form-field.types';

/**
 * What `kbq-stepper` needs from the number input of its form field, implemented by `KbqNumberInput`. Declared here,
 * since `@koobiq/components/input` depends on the form field and not the other way round. It is not the form field
 * control: that is `KbqInput` on the same element.
 *
 * @docs-private
 */
export type KbqStepperControl = {
    /**
     * Whether the input is disabled. Read by the template, so it has to be backed by a signal for the stepper to
     * follow it.
     */
    readonly disabled: boolean;
    /** Whether the field is read-only: the stepper stays visible but does not step. */
    readonly readonly: Signal<boolean>;
    /** The value a click on the stepper adds or subtracts. */
    readonly step: Signal<number>;
    /** Increases the value by `step`. */
    stepUp: (step: number) => void;
    /** Decreases the value by `step`. */
    stepDown: (step: number) => void;
};

/**
 * Checks whether the given value is the number input: its `controlType` is `input-number`, and it matches
 * `KbqStepperControl`.
 */
const isStepperControl = (
    control: unknown
): control is KbqStepperControl & { readonly controlType: 'input-number' } => {
    return (
        !!control &&
        typeof control === 'object' &&
        'controlType' in control &&
        control.controlType === 'input-number' &&
        'stepUp' in control &&
        typeof control.stepUp === 'function' &&
        'stepDown' in control &&
        typeof control.stepDown === 'function'
    );
};

const getKbqStepperToggleMissingControlError = (): Error => {
    return Error('You should use kbq-stepper with kbqNumberInput');
};

/**
 * Timeout duration when clicking the up/down arrow
 *
 * @internal
 */
export const KBQ_STEPPER_INITIAL_TIMEOUT = 300;

/**
 * Interval delay when clicking the up/down arrow
 *
 * @internal
 */
export const KBQ_STEPPER_INTERVAL_DELAY = 75;

/** Component which allow to increment or decrement number value. */
@Component({
    selector: 'kbq-stepper',
    imports: [KbqIconModule],
    template: `
        <i
            aria-hidden="true"
            class="kbq-stepper-step-up"
            color="contrast-fade"
            kbq-icon-button="kbq-chevron-up-s_16"
            size="compact"
            [tabindex]="-1"
            [autoColor]="true"
            [disabled]="inactive()"
            (mousedown)="onStepUp($event)"
        ></i>
        <i
            aria-hidden="true"
            class="kbq-stepper-step-down"
            color="contrast-fade"
            kbq-icon-button="kbq-chevron-down-s_16"
            size="compact"
            [tabindex]="-1"
            [autoColor]="true"
            [disabled]="inactive()"
            (mousedown)="onStepDown($event)"
        ></i>
    `,
    styleUrl: 'stepper.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-stepper',
        // `visibility` keeps the field's geometry stable while the control is disabled and takes the
        // buttons out of the accessibility tree; they are already outside the tab order (`tabindex=-1`).
        '[style.visibility]': 'visibility()',
        '[attr.aria-hidden]': 'visibility() === "hidden"'
    },
    exportAs: 'kbqStepper'
})
export class KbqStepper {
    private readonly formField = inject(KBQ_FORM_FIELD, { optional: true });
    private readonly document = inject(DOCUMENT);
    private readonly destroyRef = inject(DestroyRef);

    /** Emitted when the stepper is incremented. */
    readonly stepUp = output<void>();

    /** Emitted when the stepper is decremented. */
    readonly stepDown = output<void>();

    /** @docs-private */
    protected readonly mouseUp = new Subject<void>();

    /**
     * Timing observable simulating long press in native input-number.
     * - Value increases/decreases by step immediately.
     * - Brief pause (`300ms`, {@link KBQ_STEPPER_INITIAL_TIMEOUT})
     * - Numbers start running upward/downward with selected speed
     * (controlled by interval period, {@link KBQ_STEPPER_INTERVAL_DELAY})
     */
    private readonly longPress = timer(KBQ_STEPPER_INITIAL_TIMEOUT).pipe(
        concatMap(() => interval(KBQ_STEPPER_INTERVAL_DELAY)),
        takeUntilDestroyed(),
        takeUntil(this.mouseUp)
    );

    /**
     * Form field number control. Resolved once per control change instead of on every template read.
     *
     * @docs-private
     */
    protected readonly control = computed(() => {
        const control = this.formField?.control();
        // `formFieldControl` here is `KbqInput` (it owns the `KbqFormFieldControl` provider on
        // `<input kbqNumberInput>`), not the number-input itself: `stepUp`/`stepDown`/`step`
        // live on the sibling `KbqNumberInput` directive, reachable only via `KbqInput.numberInput`.
        const inputNumberControl =
            control?.controlType === 'input-number' && 'numberInput' in control ? control.numberInput : null;

        if (!isStepperControl(inputNumberControl)) {
            throw getKbqStepperToggleMissingControlError();
        }

        return inputNumberControl;
    });

    /**
     * Whether the steps are blocked. A read-only field keeps the stepper visible but inactive.
     *
     * @docs-private
     */
    protected readonly inactive = computed(() => this.control().disabled || this.control().readonly());

    /**
     * Whether the stepper is rendered: a disabled field hides it, a read-only one keeps it.
     *
     * @docs-private
     */
    protected readonly visibility = computed(() => (this.control().disabled ? 'hidden' : 'visible'));

    constructor() {
        this.destroyRef.onDestroy(() => this.mouseUp.complete());
    }

    /** @docs-private */
    onStepUp(event: MouseEvent): void {
        this.handleStep(event, (control) => control.stepUp(control.step()), this.stepUp);
    }

    /** @docs-private */
    onStepDown(event: MouseEvent): void {
        this.handleStep(event, (control) => control.stepDown(control.step()), this.stepDown);
    }

    private handleStep(
        event: MouseEvent,
        step: (control: KbqStepperControl) => void,
        emitter: OutputEmitterRef<void>
    ): void {
        const control = this.control();

        if (this.inactive()) return;

        const performStep = () => {
            step(control);
            emitter.emit();
        };

        performStep();
        // handle case when cursor is out of viewport.
        fromEvent(this.document, 'mouseup')
            .pipe(take(1), takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.mouseUp.next());
        this.longPress.subscribe(performStep);
        event.preventDefault();
    }
}
