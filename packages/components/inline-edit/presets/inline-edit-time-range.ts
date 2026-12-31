import {
    ChangeDetectionStrategy,
    Component,
    Directive,
    effect,
    inject,
    type OnInit,
    type Signal,
    signal,
    type TemplateRef,
    untracked,
    viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { KbqLocaleOverridesDirective, type KbqTimeRangeLocaleConfiguration } from '@koobiq/components/core';
import {
    KBQ_TIME_RANGE_LOCALE_CONFIGURATION,
    KbqTimeRange,
    type KbqTimeRangeRange,
    KbqTimeRangeService
} from '@koobiq/components/time-range';
import { KbqInlineEditPlaceholder, type KbqInlineEditValue } from '../inline-edit';
import {
    KbqInlineEditPresetDirective,
    KbqInlineEditViewState,
    KbqInlineEditViewStateToken,
    KbqInlineEditViewType
} from './inline-edit-preset';

/** Title formatting for the time-range view template. */
class KbqInlineEditTimeRangeViewState extends KbqInlineEditViewState {
    private service: KbqTimeRangeService<unknown> | null = null;
    private localeConfiguration: Signal<KbqTimeRangeLocaleConfiguration> | null = null;

    attach(service: KbqTimeRangeService<unknown>, localeConfiguration: Signal<KbqTimeRangeLocaleConfiguration>): void {
        this.service = service;
        this.localeConfiguration = localeConfiguration;
    }

    title(value: unknown): string | null {
        if (value == null || typeof value !== 'object') return null;

        const text = this.formattedTitle(value as KbqTimeRangeRange);

        return text ? text : null;
    }

    /** Mirrors `KbqTimeRangeTitle` formatted title using the public service API. */
    private formattedTitle(timeRange: KbqTimeRangeRange): string {
        const service = this.service;
        const localeConfiguration = this.localeConfiguration?.();

        if (!service || !localeConfiguration) return '';

        const context = {
            ...timeRange,
            ...service.getTimeRangeTypeUnits(timeRange.type)
        };
        const timeRangeUnit = service.getTimeRangeUnitByType(context.type);

        if (timeRangeUnit === 'other') {
            switch (context.type) {
                case 'range': {
                    return service.dateFormatter.rangeLongDate(
                        service.dateAdapter.deserialize(context.startDateTime ?? ''),
                        service.dateAdapter.deserialize(context.endDateTime ?? '')
                    );
                }
                case 'allTime': {
                    return localeConfiguration.editor.allTime;
                }
                case 'currentQuarter': {
                    return localeConfiguration.editor.currentQuarter;
                }
                case 'currentYear': {
                    return localeConfiguration.editor.currentYear;
                }
                default: {
                    return '';
                }
            }
        }

        if (!context.startDateTime) return '';

        return service.dateFormatter.duration(
            service.dateAdapter.deserialize(context.startDateTime),
            service.dateAdapter.today(),
            [timeRangeUnit],
            false,
            localeConfiguration.durationTemplate.title
        );
    }
}

/** Default View Mode of `kbqInlineEditTimeRange`. Not a preset: the directive creates it only to hold the template. */
@Component({
    selector: 'kbq-inline-edit-time-range-view',
    imports: [KbqInlineEditPlaceholder],
    template: `
        <ng-template #view let-value>
            @if (state.title(value); as text) {
                <span class="kbq-inline-edit-time-range__text">{{ text }}</span>
            } @else {
                <span kbqInlineEditPlaceholder>{{ state.placeholder() || state.empty() }}</span>
            }
        </ng-template>
    `,
    providers: [{ provide: KbqInlineEditViewStateToken, useClass: KbqInlineEditTimeRangeViewState }],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTimeRangeView {
    readonly state = inject(KbqInlineEditViewStateToken) as KbqInlineEditTimeRangeViewState;

    readonly view = viewChild.required<TemplateRef<unknown>>('view');
}

const sameRange = (left: KbqInlineEditValue, right: KbqInlineEditValue): boolean => {
    if (left == null || right == null || typeof left !== 'object' || typeof right !== 'object') return left === right;

    const first = left as KbqTimeRangeRange;
    const second = right as KbqTimeRangeRange;

    return (
        first.type === second.type &&
        first.startDateTime === second.startDateTime &&
        first.endDateTime === second.endDateTime
    );
};

/**
 * Default View Mode for `kbq-time-range` inside `kbq-inline-edit`.
 * The time range keeps `formControl` / `formControlName`. This directive only registers the view.
 */
@Directive({
    selector: 'kbq-time-range[kbqInlineEditTimeRange]',
    providers: [{ provide: KbqInlineEditViewType, useValue: KbqInlineEditTimeRangeView }]
})
export class KbqInlineEditTimeRange extends KbqInlineEditPresetDirective implements OnInit {
    private readonly timeRange = inject(KbqTimeRange, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly timeRangeService = inject(KbqTimeRangeService);
    private readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'timeRange',
        KBQ_TIME_RANGE_LOCALE_CONFIGURATION
    );

    constructor() {
        super();

        effect(() => {
            this.state.placeholder.set(this.localeConfiguration().title.placeholder);
        });

        effect((onCleanup) => {
            if (this.inlineEdit.mode() !== 'edit') return;

            const openTimer = setTimeout(() => {
                if (this.destroyRef.destroyed || this.inlineEdit.mode() !== 'edit') return;

                untracked(() => this.timeRange.openPopover());
            });

            onCleanup(() => clearTimeout(openTimer));
        });
    }

    ngOnInit(): void {
        const control = this.ngControl?.control;

        if (!control) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        (this.state as KbqInlineEditTimeRangeViewState).attach(this.timeRangeService, this.localeConfiguration);

        this.registerView({
            read: () => current() as KbqInlineEditValue,
            write: (value) => control.setValue(value),
            compare: sameRange,
            enter: 'modifier'
        });
    }
}
