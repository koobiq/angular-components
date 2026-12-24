import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    output,
    signal,
    viewChild,
    ViewEncapsulation
} from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { type KbqOption, KbqOptionModule, KbqTestId } from '@koobiq/components/core';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIcon } from '@koobiq/components/icon';
import { KbqSelect, KbqSelectModule } from '@koobiq/components/select';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { KBQ_FILTER_BAR_HOST, type KbqFilter, type KbqPipe, type KbqPipeTemplate } from './filter-bar.types';
import { KBQ_FILTER_BAR_NAME_RESOLVER, type KbqFilterBarNameContext } from './filter-bar-name';
import { getId } from './pipes/base-pipe';

@Component({
    selector: 'kbq-pipe-add',
    imports: [
        KbqDropdownModule,
        KbqToolTipModule,
        KbqButtonModule,
        KbqIcon,
        KbqOptionModule,
        KbqSelectModule,
        KbqTestId
    ],
    template: `
        <kbq-select #select [tabIndex]="-1" [multiple]="true" [value]="addedPipes()" [compareWith]="compareWith">
            <button
                kbq-button
                kbq-select-matcher
                kbqTestId="filter-bar-pipe-add-button"
                type="button"
                color="contrast-fade"
                kbqStyle="outline"
                [kbqTooltip]="filterBar.localeConfiguration().add.tooltip"
                [attr.aria-label]="filterBar.localeConfiguration().add.tooltip"
                [class]="{ 'kbq-active': select.panelOpen }"
            >
                <i kbq-icon="kbq-plus_16" aria-hidden="true"></i>
            </button>

            @for (template of filterBar.pipeTemplates(); track template) {
                <kbq-option
                    #option
                    [userSelect]="true"
                    [value]="template"
                    [showCheckbox]="false"
                    (click)="addPipeFromTemplate(option)"
                    (keydown.enter)="addPipeFromTemplate(option)"
                    (keydown.space)="addPipeFromTemplate(option)"
                >
                    {{ resolveTemplateName(template) }}
                </kbq-option>
            }
        </kbq-select>

        <!-- Announces a newly-added pipe to assistive tech (WCAG 4.1.3). -->
        <div class="cdk-visually-hidden" aria-live="polite" aria-atomic="true">{{ announcement() }}</div>
    `,
    styleUrl: 'pipe-add.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'kbq-pipe-add'
    }
})
export class KbqPipeAdd {
    /** KbqFilterBar instance */
    protected readonly filterBar = inject(KBQ_FILTER_BAR_HOST);
    private readonly nameResolverFromDi = inject(KBQ_FILTER_BAR_NAME_RESOLVER);

    /** template of filter */
    readonly filterTemplate = input<KbqFilter>({
        name: '',
        pipes: [],
        readonly: false,
        disabled: false,
        changed: false,
        saved: false
    });

    /** Event that is generated after add pipe. */
    readonly onAddPipe = output<KbqPipeTemplate>();

    /** @docs-private */
    readonly select = viewChild.required(KbqSelect);

    /**
     * Ids of the pipes already added to the current filter. Used to open an already-added pipe.
     * Derived from the `filter` signal so it stays in sync without the retired `changes` bus.
     */
    readonly addedPipes = computed(() => this.filterBar.filter()?.pipes.map((pipe: KbqPipe) => getId(pipe)) ?? []);

    /**
     * Visually-hidden live-region text announcing a newly-added pipe to assistive tech (WCAG 4.1.3).
     *
     * @docs-private
     */
    protected readonly announcement = signal('');

    addPipeFromTemplate(option: KbqOption) {
        if (option.selected) {
            // Clear the request once dispatched: subscribers are notified synchronously, and a value left
            // behind would be replayed to anyone reading the subject directly.
            this.filterBar.openPipe.next(getId(option.value));
            this.filterBar.openPipe.next(null);
        } else {
            option.select();

            const current = this.filterBar.filter() ?? structuredClone(this.filterTemplate());

            // Build a new filter reference (immutable add) so the `filter` model reacts; keep `pipes` on a
            // new-reference-on-change model instead of an in-place push. `model.set(...)` auto-emits
            // `filterChange` for the two-way binding.
            this.filterBar.filter.set({
                ...current,
                changed: true,
                pipes: [
                    ...current.pipes,
                    Object.assign({}, option.value, {
                        values: undefined,
                        valueTemplate: undefined,
                        selectionCount: undefined,
                        openOnAdd: true
                    })
                ]
            });

            this.onAddPipe.emit(option.value);

            const message = this.filterBar
                .localeConfiguration()
                .add.addedAnnouncement.replace('{{ name }}', this.resolveTemplateName(option.value));

            // Empty then re-fill on the next tick so an identical consecutive message still changes the
            // live-region text node and is re-announced (a same-string `set` would be an `Object.is` no-op
            // that assistive tech never picks up).
            this.announcement.set('');
            setTimeout(() => this.announcement.set(message));
        }

        this.select().close();
    }

    /**
     * Function to compare the option values with the selected values. The first argument
     * is a value from an option. The second is a value from the selection. A boolean
     * should be returned.
     */
    compareWith(o1: KbqPipe, o2: string): boolean {
        return getId(o1) === o2;
    }

    /**
     * Resolves a display name for the given pipe template.
     *
     * Constructs a context with kind `'pipe-template'` where both `pipe` and `source` are the template,
     * then asks the host filter bar first and the DI resolver second, falling back to `template.name`.
     */
    protected resolveTemplateName(template: KbqPipeTemplate): string {
        const fallback = template.name ?? '';
        const nameKey = template.nameKey;

        if (!nameKey) return fallback;

        const context: KbqFilterBarNameContext = {
            key: nameKey,
            fallback,
            kind: 'pipe-template',
            pipe: template,
            source: template
        };

        return this.filterBar.resolveName?.(context) ?? this.nameResolverFromDi(context) ?? fallback;
    }
}
