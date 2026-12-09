import { coerceBooleanProperty } from '@angular/cdk/coercion';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    Directive,
    input,
    type OnChanges,
    signal,
    type SimpleChanges,
    untracked,
    ViewEncapsulation
} from '@angular/core';
import { outputToObservable, toObservable } from '@angular/core/rxjs-interop';
import { filter, map, merge, type Observable, switchMap } from 'rxjs';
import { type KbqSiblingPopup, kbqSiblingPopupProvider } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import type { KbqDatepicker } from './datepicker.component';

/** Can be used to override the icon of a `kbqDatepickerToggle`. */
@Directive({
    selector: '[kbqDatepickerToggleIcon]'
})
export class KbqDatepickerToggleIcon {}

@Component({
    selector: 'kbq-datepicker-toggle-icon',
    imports: [KbqIconModule],
    template: `
        <ng-content select="[kbqDatepickerToggleIcon]">
            <i
                color="contrast-fade"
                aria-hidden="true"
                kbq-icon-button="kbq-calendar-o_16"
                [tabindex]="-1"
                [class.kbq-active]="datepicker() && datepicker().opened"
                [disabled]="disabled"
                [autoColor]="true"
            ></i>
        </ng-content>
    `,
    styleUrl: './datepicker-toggle.scss',
    providers: [kbqSiblingPopupProvider(KbqDatepickerToggleIconComponent)],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-datepicker-toggle-icon',
        '[attr.aria-expanded]': 'datepicker().opened',
        '[attr.aria-disabled]': 'disabled',
        '(mousedown)': 'onMousedown($event)',
        '(click)': 'open($event)'
    }
})
export class KbqDatepickerToggleIconComponent<D> implements OnChanges, KbqSiblingPopup {
    /** @docs-private */
    readonly disabledInput = input<boolean | undefined, boolean | string | null | undefined>(undefined, {
        alias: 'disabled',
        transform: booleanAttribute
    });

    /** Datepicker instance that the button will toggle. */
    readonly datepicker = input<KbqDatepicker<D>>(undefined!, { alias: 'for' });

    private readonly disabledState = signal(false);

    /**
     * Emits `true` when the calendar opens and `false` when it closes. Part of the `KbqSiblingPopup`
     * contract.
     *
     * Built on top of the `datepicker` signal rather than read once, because the instance is bound after the
     * consumers of this stream (a tooltip on the same element subscribes in its constructor) and may be
     * swapped later.
     */
    readonly openedChange: Observable<boolean> = toObservable(this.datepicker).pipe(
        filter(Boolean),
        switchMap((datepicker) =>
            merge(
                outputToObservable(datepicker.openedStream).pipe(map(() => true)),
                outputToObservable(datepicker.closedStream).pipe(map(() => false))
            )
        )
    );

    /** Whether the calendar was open when the toggle was pressed. */
    private openedOnPress = false;

    /** Whether the toggle button is disabled. */
    get disabled(): boolean {
        return this.datepicker().disabled || !!this.datepicker().datepickerInput?.readonly() || this.disabledState();
    }

    set disabled(value: boolean) {
        this.disabledState.set(coerceBooleanProperty(value));
    }

    /** Whether the calendar is currently on screen. Part of the `KbqSiblingPopup` contract. */
    get isAttached(): boolean {
        return !!this.datepicker()?.opened;
    }

    ngOnChanges(changes: SimpleChanges) {
        // A bound input is handed to its member; unbound, it leaves what code wrote.
        if (changes['disabledInput']) {
            const disabled = this.disabledInput();

            if (disabled !== undefined) this.disabled = disabled;
        }
    }

    /** Opens the calendar, moving the focus to its input; closes it instead when it was open at the press. */
    open($event: MouseEvent) {
        // Untracked: called from a consumer's `effect()`, the state read on the way — the inputs, `disabled` — would
        // make the effect run again whenever it changes.
        untracked(() => this.toggleCalendar($event));
    }

    /** Body of `open()`. */
    private toggleCalendar($event: MouseEvent): void {
        const datepicker = this.datepicker();
        const openedOnPress = this.openedOnPress;

        this.openedOnPress = false;

        if (!datepicker || this.disabled) return;

        $event.stopPropagation();

        // A click on the toggle of an open calendar closes it. The overlay has usually done so before the click gets
        // here, taking it for a click outside the calendar.
        if (openedOnPress) {
            datepicker.close();

            return;
        }

        // The input, not the icon, handles the keys of the datepicker and gets the focus back once it closes.
        datepicker.datepickerInput?.focus();
        datepicker.open();
    }

    /** @docs-private */
    protected onMousedown(event: MouseEvent): void {
        // A press on the icon, focusable by its `tabindex`, would take the focus from the input.
        event.preventDefault();

        this.openedOnPress = !!this.datepicker()?.opened;
    }
}
