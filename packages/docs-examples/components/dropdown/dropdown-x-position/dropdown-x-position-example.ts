import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqDividerModule } from '@koobiq/components/divider';
import { KbqDropdownModule, type KbqDropdownPositionX } from '@koobiq/components/dropdown';

/**
 * @title Dropdown xPosition
 */
@Component({
    selector: 'dropdown-x-position-example',
    imports: [KbqDropdownModule, KbqButtonModule, KbqDividerModule],
    template: `
        <div class="kbq-layout-row kbq-layout-gap-s">
            @for (pos of positions; track pos) {
                <button kbq-button type="button" (click)="setPosition(pos)">{{ pos }}</button>
            }
        </div>

        <button kbq-button type="button" [kbqDropdownTriggerFor]="appDropdown">Dropdown ({{ xPosition() }})</button>

        <kbq-dropdown #appDropdown="kbqDropdown" [xPosition]="xPosition()">
            <button kbq-dropdown-item type="button">Dropdown option 1</button>
            <button kbq-dropdown-item type="button">Dropdown option 2</button>
            <kbq-divider />
            <button kbq-dropdown-item type="button">Dropdown option 3</button>
        </kbq-dropdown>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-s'
    }
})
export class DropdownXPositionExample {
    readonly positions: KbqDropdownPositionX[] = ['before', 'after', 'center'];
    readonly xPosition = signal<KbqDropdownPositionX>('center');

    setPosition(pos: KbqDropdownPositionX) {
        this.xPosition.set(pos);
    }
}
