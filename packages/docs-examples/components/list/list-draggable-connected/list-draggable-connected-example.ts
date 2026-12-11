import { moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, signal, type WritableSignal } from '@angular/core';
import { KbqListModule, type KbqListSelectionDroppedEvent } from '@koobiq/components/list';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Draggable list with transfer between lists
 */
@Component({
    selector: 'list-draggable-connected-example',
    imports: [KbqListModule],
    template: `
        <div class="kbq-layout-row kbq-layout-gap-l">
            <kbq-list-selection
                #available="kbqListSelection"
                class="kbq-flex"
                dragCursor="grab"
                [connectedTo]="[selected]"
                [draggable]="true"
                (dropped)="dropped($event)"
            >
                @for (metric of availableMetrics(); track metric.id) {
                    <kbq-list-option [value]="metric">{{ metric.label }}</kbq-list-option>
                }
            </kbq-list-selection>

            <kbq-list-selection
                #selected="kbqListSelection"
                class="kbq-flex"
                dragCursor="grab"
                [connectedTo]="[available]"
                [draggable]="true"
                (dropped)="dropped($event)"
            >
                @for (metric of selectedMetrics(); track metric.id) {
                    <kbq-list-option [value]="metric">{{ metric.label }}</kbq-list-option>
                }
            </kbq-list-selection>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ListDraggableConnectedExample {
    protected readonly t = injectTranslation(TRANSLATIONS);

    private readonly metricIds = Array.from({ length: this.t().metrics.length }, (_, index) => index + 1);

    protected readonly available = signal(this.metricIds.slice(0, -1));
    protected readonly selected = signal(this.metricIds.slice(-1));
    protected readonly availableMetrics = computed(() => this.available().map((id) => this.t().metrics[id - 1]!));
    protected readonly selectedMetrics = computed(() => this.selected().map((id) => this.t().metrics[id - 1]!));

    protected dropped({
        previousIndex,
        currentIndex,
        previousContainer,
        container,
        option
    }: KbqListSelectionDroppedEvent): void {
        // `previousContainer` and `container` identify the lists, but only the consumer knows which
        // array backs which list — here the dragged value itself is the lookup key.
        const fromAvailable = this.available().includes(option.value.id);
        const source = fromAvailable ? this.available : this.selected;

        if (previousContainer === container) {
            this.reorder(source, previousIndex, currentIndex);

            return;
        }

        const target = fromAvailable ? this.selected : this.available;

        this.transfer(source, target, previousIndex, currentIndex);
    }

    private reorder(list: WritableSignal<number[]>, previousIndex: number, currentIndex: number): void {
        const items = [...list()];

        moveItemInArray(items, previousIndex, currentIndex);

        list.set(items);
    }

    private transfer(
        source: WritableSignal<number[]>,
        target: WritableSignal<number[]>,
        previousIndex: number,
        currentIndex: number
    ): void {
        const from = [...source()];
        const to = [...target()];

        transferArrayItem(from, to, previousIndex, currentIndex);

        source.set(from);
        target.set(to);
    }
}
