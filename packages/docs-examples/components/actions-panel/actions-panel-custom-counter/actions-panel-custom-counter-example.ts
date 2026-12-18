import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    TemplateRef,
    viewChild
} from '@angular/core';
import { KbqActionsPanel, type KbqActionsPanelRef } from '@koobiq/components/actions-panel';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqDividerModule } from '@koobiq/components/divider';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqOverflowItemsModule } from '@koobiq/components/overflow-items';
import { KbqToastService } from '@koobiq/components/toast';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

type ExampleAction = {
    id: string;
    icon: string;
    label: string;
    divider?: boolean;
};

/**
 * @title Actions panel custom counter
 */
@Component({
    selector: 'actions-panel-custom-counter-example',
    imports: [
        KbqOverflowItemsModule,
        KbqButtonModule,
        KbqIconModule,
        KbqDropdownModule,
        KbqDividerModule,
        KbqToolTipModule
    ],
    template: `
        <button kbq-button type="button" (click)="open()">{{ t().open }}</button>

        <ng-template let-data>
            <div #kbqOverflowItems="kbqOverflowItems" kbqOverflowItems>
                <div order="99" [kbqOverflowItem]="action.Counter">
                    <div class="example-counter">
                        <div class="kbq-text-normal-medium">{{ t().selected }} {{ data.selected }}</div>
                        <span
                            class="example-counter-extra kbq-text-normal"
                            tabindex="0"
                            [attr.aria-label]="t().totalInGroupsAria(data.counter)"
                            [kbqTooltip]="t().totalInGroups"
                            [kbqTooltipOffset]="22"
                        >
                            +{{ data.counter }}
                        </span>
                    </div>
                    <kbq-divider class="example-divider-vertical" [vertical]="true" />
                </div>

                @for (action of actions(); track action.id) {
                    <div [kbqOverflowItem]="action.id">
                        @if (action.divider) {
                            <kbq-divider class="example-divider-vertical" [vertical]="true" />
                        }
                        <button
                            type="button"
                            color="contrast"
                            kbq-button
                            [class.kbq-layout-margin-left-xxs]="!$first"
                            (click)="onAction(action)"
                        >
                            <i [kbq-icon]="action.icon"></i>
                            {{ action.label }}
                        </button>
                    </div>
                }
            </div>

            @let hiddenItemIDs = kbqOverflowItems.hiddenItemIDs();
            <!-- ignores when only action.Counter is hidden -->
            @if (hiddenItemIDs.size > 1) {
                <button
                    kbqOverflowItemsResult
                    type="button"
                    color="contrast"
                    kbq-button
                    [attr.aria-label]="t().more"
                    [kbqDropdownTriggerFor]="dropdown"
                >
                    <i kbq-icon="kbq-ellipsis-vertical_16"></i>
                </button>
            }

            <kbq-dropdown #dropdown="kbqDropdown">
                <div class="example-counter-dropdown">
                    <div>{{ t().selected }} {{ data.selected }}</div>
                    <span
                        class="example-counter-extra kbq-text-normal"
                        tabindex="0"
                        [attr.aria-label]="t().totalInGroupsAria(data.counter)"
                        [kbqTooltip]="t().totalInGroups"
                        [kbqTooltipOffset]="22"
                    >
                        +{{ data.counter }}
                    </span>
                </div>
                <kbq-divider />

                @for (action of actions(); track action.id) {
                    @if (hiddenItemIDs.has(action.id)) {
                        @if (action.divider && hiddenItemIDs.has(actions()[$index - 1]?.id)) {
                            <kbq-divider />
                        }
                        <button kbq-dropdown-item type="button" (click)="onAction(action)">
                            <i [kbq-icon]="action.icon"></i>
                            {{ action.label }}
                        </button>
                    }
                }
            </kbq-dropdown>
        </ng-template>
    `,
    styles: `
        :host {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 64px;
            overflow: hidden;
        }

        .example-counter {
            margin: 0 var(--kbq-size-m);
        }

        .example-counter-extra {
            margin-left: var(--kbq-size-xxs);
            outline: none;
        }

        .example-counter-extra:focus-visible {
            outline: 2px solid var(--kbq-states-line-focus-theme);
        }

        .example-counter > .example-counter-extra {
            color: var(--kbq-foreground-on-contrast-secondary);
        }

        .example-counter,
        .example-counter-dropdown {
            display: flex;
            align-items: center;
            user-select: none;
            white-space: nowrap;
        }

        .example-counter-dropdown {
            font-weight: var(--kbq-typography-text-normal-strong-font-weight);
            margin: var(--kbq-size-s) var(--kbq-size-m);
        }

        .kbq-overflow-item {
            display: flex;
            align-items: center;
        }

        .example-divider-vertical {
            background-color: var(--kbq-actions-panel-vertical-divider-background-color);
            height: var(--kbq-actions-panel-vertical-divider-height) !important;
            margin: var(--kbq-actions-panel-vertical-divider-margin);
        }
    `,
    providers: [KbqActionsPanel],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ActionsPanelCustomCounterExample {
    private readonly actionsPanel = inject(KbqActionsPanel, { self: true });
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly toast = inject(KbqToastService);

    private readonly templateRef = viewChild.required(TemplateRef);

    private actionsPanelRef: KbqActionsPanelRef | null = null;

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly actions = computed<ExampleAction[]>(() => [
        { id: 'Responsible', icon: 'kbq-user_16', label: this.t().responsible },
        { id: 'Link to incident', icon: 'kbq-link_16', label: this.t().linkToIncident },
        { id: 'Remove', icon: 'kbq-trash_16', label: this.t().remove, divider: true }
    ]);
    protected readonly action = { Counter: 'counter' };

    constructor() {
        afterNextRender(() => this.open());
    }

    protected counterLabel(counter: number): string {
        return `Total number of items in selected groups: +${counter}`;
    }

    protected open(): void {
        if (this.actionsPanelRef) return;

        this.actionsPanelRef = this.actionsPanel.open(this.templateRef(), {
            data: { selected: 3, counter: 6 },
            overlayContainer: this.elementRef
        });

        this.actionsPanelRef.afterOpened.subscribe(() => {
            console.log('ActionsPanel opened');
        });

        this.actionsPanelRef.afterClosed.subscribe((result) => {
            console.log('ActionsPanel closed by action:', result);
            this.actionsPanelRef = null;
        });
    }

    protected onAction(action: ExampleAction): void {
        this.toast.show({ title: this.t().actionInitiated(action.label) });
    }
}
