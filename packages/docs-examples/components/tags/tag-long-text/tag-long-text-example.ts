import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqTagsModule } from '@koobiq/components/tags';

/**
 * @title Tag Long Text
 */
@Component({
    selector: 'tag-long-text-example',
    imports: [
        KbqTagsModule,
        KbqIconModule
    ],
    template: `
        <kbq-tag [color]="colors.ContrastFade">
            Typically, tags are associated with the «Delete» button, allowing users to remove the selected value from
            the input field. However, there are instances when it is desirable to prevent the deletion of a tag, in
            which case the cross must be concealed.
            <button type="button" kbqTagRemove [tabIndex]="0">
                <i kbq-icon="kbq-xmark-s_16"></i>
            </button>
        </kbq-tag>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-top-5xl kbq-layout-margin-bottom-5xl kbq-layout-margin-left-m kbq-layout-margin-right-m kbq-layout-align-center-center kbq-layout-row'
    }
})
export class TagLongTextExample {
    colors = KbqComponentColors;
}
