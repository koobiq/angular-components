import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqListModule } from '@koobiq/components/list';
import { KbqPopoverModule } from '@koobiq/components/popover';
import { KbqResizable, KbqResizer } from '@koobiq/components/resizer';
import { KbqTagsModule } from '@koobiq/components/tags';
import { KbqToolTipModule } from '@koobiq/components/tooltip';

@Component({
    selector: 'e2e-pointer-interaction',
    imports: [
        KbqButtonModule,
        KbqListModule,
        KbqPopoverModule,
        KbqResizable,
        KbqResizer,
        KbqTagsModule,
        KbqToolTipModule
    ],
    template: `
        <div data-testid="e2eScreenshotTarget">
            <div style="display: flex; gap: 16px">
                <kbq-list-selection style="width: 160px" [connectedTo]="[target]" [draggable]="true">
                    <kbq-list-option data-testid="source" value="one">One</kbq-list-option>
                    <kbq-list-option value="two">Two</kbq-list-option>
                </kbq-list-selection>
                <kbq-list-selection
                    #target="kbqListSelection"
                    style="width: 160px"
                    [draggable]="true"
                    (dropped)="transferred.set($event.previousContainer !== $event.container)"
                >
                    <kbq-list-option data-testid="target" value="three">Three</kbq-list-option>
                </kbq-list-selection>
            </div>

            <kbq-tag-list [draggable]="true" (dropped)="tagIndex.set($event.currentIndex)">
                <kbq-tag data-testid="first">Alpha</kbq-tag>
                <kbq-tag>Bravo</kbq-tag>
                <kbq-tag data-testid="last">Charlie</kbq-tag>
            </kbq-tag-list>

            <div kbqResizable data-testid="panel" style="width: 160px; max-width: 240px">
                <div
                    data-testid="handle"
                    style="margin-left: auto; width: 10px; height: 40px"
                    [kbqResizer]="[1, 0]"
                ></div>
            </div>

            <button
                kbq-button
                data-testid="button"
                kbqTooltip="Unrelated action"
                style="position: absolute; top: 80px; left: 520px; cursor: pointer"
                [kbqEnterDelay]="0"
            >
                Action
            </button>
            <button data-testid="native">Native button</button>
            <button
                data-testid="popoverTrigger"
                kbqPopover
                kbqTrigger="hover"
                kbqPopoverPlacement="bottom"
                style="position: absolute; top: 220px; left: 320px"
                [kbqPopoverContent]="content"
            >
                List in popover
            </button>
            <ng-template #content>
                <kbq-list-selection
                    data-testid="popoverList"
                    style="width: 160px"
                    [draggable]="true"
                    (dropped)="popoverIndex.set($event.currentIndex)"
                >
                    <kbq-list-option data-testid="popoverFirst" value="one">One</kbq-list-option>
                    <kbq-list-option value="two">Two</kbq-list-option>
                    <kbq-list-option data-testid="popoverLast" value="three">Three</kbq-list-option>
                </kbq-list-selection>
            </ng-template>
            <output data-testid="popoverIndex">{{ popoverIndex() }}</output>
            <output data-testid="transferred">{{ transferred() }}</output>
            <output data-testid="tagIndex">{{ tagIndex() }}</output>
        </div>
    `,
    styles: `
        [data-testid='native'] {
            position: absolute;
            top: 160px;
            left: 520px;
            cursor: pointer;
            background: white;
        }

        [data-testid='native']:hover {
            background: red;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-testid': 'e2ePointerInteraction' }
})
export class E2ePointerInteraction {
    protected readonly popoverIndex = signal(-1);
    protected readonly transferred = signal(false);
    protected readonly tagIndex = signal(-1);
}
