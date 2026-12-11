import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqDividerModule } from '@koobiq/components/divider';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqToggleModule } from '@koobiq/components/toggle';

/**
 * @title Dropdown safe area
 */
@Component({
    selector: 'dropdown-safe-area-example',
    imports: [KbqDropdownModule, KbqToggleModule, KbqButtonModule, KbqIconModule, KbqDividerModule],
    template: `
        <kbq-toggle [checked]="safeArea()" (change)="safeArea.set($event.checked)">Safe Area</kbq-toggle>

        <button kbq-button type="button" [kbqDropdownTriggerFor]="appDropdown">
            File
            <i kbq-icon="kbq-chevron-down-s_16"></i>
        </button>

        <kbq-dropdown #appDropdown="kbqDropdown" [safeArea]="safeArea()">
            <button kbq-dropdown-item type="button">New</button>
            <button kbq-dropdown-item type="button">Open</button>
            <button kbq-dropdown-item type="button" [kbqDropdownTriggerFor]="appDropdownNested">Share</button>
            <button kbq-dropdown-item type="button">Save</button>
            <button kbq-dropdown-item type="button">Save as...</button>
            <button kbq-dropdown-item type="button">Rename</button>
            <button kbq-dropdown-item type="button">Move</button>

            <kbq-divider />

            <button kbq-dropdown-item type="button">Print</button>
        </kbq-dropdown>

        <kbq-dropdown #appDropdownNested="kbqDropdown">
            <button kbq-dropdown-item type="button">Email as attachment</button>
            <button kbq-dropdown-item type="button">Publish to web</button>
            <button kbq-dropdown-item type="button">Share with people</button>
        </kbq-dropdown>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-s'
    }
})
export class DropdownSafeAreaExample {
    /**
     * Enabled by default so the effect is visible immediately — move the pointer diagonally from
     * "Share" toward its submenu, crossing "Save" on the way, and the submenu stays open. Toggle off
     * to compare against the default (no safe area) behavior.
     */
    readonly safeArea = signal(true);
}
