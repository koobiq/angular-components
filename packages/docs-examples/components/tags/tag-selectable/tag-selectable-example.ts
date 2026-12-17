import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type KbqTagSelectionChange, KbqTagsModule } from '@koobiq/components/tags';

/**
 * @title Tag selectable
 */
@Component({
    selector: 'tag-selectable-example',
    imports: [KbqTagsModule],
    template: `
        <kbq-tag selectable (selectionChange)="onSelectionChange($event)">Selectable tag</kbq-tag>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-align-center-center kbq-layout-row'
    }
})
export class TagSelectableExample {
    protected onSelectionChange(event: KbqTagSelectionChange): void {
        console.log('Selection changed:', event);
    }
}
