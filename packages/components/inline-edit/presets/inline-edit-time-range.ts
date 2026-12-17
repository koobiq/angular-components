import {
    ChangeDetectionStrategy,
    Component,
    type ComponentRef,
    createComponent,
    DestroyRef,
    Directive,
    effect,
    EnvironmentInjector,
    inject,
    Injector,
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
import {
    KbqInlineEdit,
    KbqInlineEditPlaceholder,
    type KbqInlineEditValue,
    type KbqInlineEditViewContext
} from '../inline-edit';
import { KBQ_INLINE_EDIT_LOCALE_CONFIGURATION } from './inline-edit-locale';

/** Title formatting for the time-range view template. */
class KbqInlineEditTimeRangeViewState {
    private service: KbqTimeRangeService<unknown> | null = null;
    private localeConfiguration: Signal<KbqTimeRangeLocaleConfiguration> | null = null;

    readonly placeholder = signal('');
    readonly empty = signal('');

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
    changeDetection: ChangeDetectionStrategy.OnPush
})
class KbqInlineEditTimeRangeView {
    readonly state = inject(KbqInlineEditTimeRangeViewState);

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
    selector: 'kbq-time-range[kbqInlineEditTimeRange]'
})
export class KbqInlineEditTimeRange implements OnInit {
    private readonly inlineEdit = inject(KbqInlineEdit);
    private readonly timeRange = inject(KbqTimeRange, { self: true });
    private readonly ngControl = inject(NgControl, { optional: true, self: true });
    private readonly timeRangeService = inject(KbqTimeRangeService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly locale = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'inlineEdit',
        KBQ_INLINE_EDIT_LOCALE_CONFIGURATION
    );
    private readonly localeConfiguration = inject(KbqLocaleOverridesDirective, { self: true }).read(
        'timeRange',
        KBQ_TIME_RANGE_LOCALE_CONFIGURATION
    );

    private readonly state = new KbqInlineEditTimeRangeViewState();
    private viewRef: ComponentRef<KbqInlineEditTimeRangeView> | null = null;

    constructor() {
        this.viewRef = createComponent(KbqInlineEditTimeRangeView, {
            environmentInjector: this.environmentInjector,
            elementInjector: Injector.create({
                providers: [{ provide: KbqInlineEditTimeRangeViewState, useValue: this.state }],
                parent: this.injector
            })
        });
        this.destroyRef.onDestroy(() => this.viewRef?.destroy());
        this.state.attach(this.timeRangeService, this.localeConfiguration);

        effect(() => {
            this.state.empty.set(this.locale().empty);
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

        if (!control || !this.viewRef) return;

        const current = signal(control.value);

        control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => current.set(value));
        this.viewRef.changeDetectorRef.detectChanges();

        const release = this.inlineEdit.registerPreset(
            this.viewRef.instance.view() as TemplateRef<KbqInlineEditViewContext>,
            () => current() as KbqInlineEditValue,
            (value) => control.setValue(value),
            { compare: sameRange, enter: 'modifier' }
        );

        this.destroyRef.onDestroy(release);
    }
}
