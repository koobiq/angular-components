import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqTagsModule } from '@koobiq/components/tags';

/**
 * @title Tag fill and style
 */
@Component({
    selector: 'tag-fill-and-style-example',
    imports: [
        KbqTagsModule,
        KbqIconModule
    ],
    template: `
        <kbq-tag [color]="colors.ContrastFade">
            <i kbqTagPrefix kbq-icon="kbq-circle-check_16"></i>
            Contrast
            <button type="button" kbqTagRemove [tabIndex]="0">
                <i kbq-icon="kbq-xmark-s_16"></i>
            </button>
        </kbq-tag>
        <kbq-tag [color]="colors.Theme">
            <i kbqTagPrefix kbq-icon="kbq-circle-check_16"></i>
            Theme
            <button type="button" kbqTagRemove [tabIndex]="0">
                <i kbq-icon="kbq-xmark-s_16"></i>
            </button>
        </kbq-tag>
        <kbq-tag [color]="colors.Error">
            <i kbqTagPrefix kbq-icon="kbq-circle-check_16"></i>
            Error
            <button type="button" kbqTagRemove [tabIndex]="0">
                <i kbq-icon="kbq-xmark-s_16"></i>
            </button>
        </kbq-tag>
        <kbq-tag [color]="colors.Warning">
            <i kbqTagPrefix kbq-icon="kbq-circle-check_16"></i>
            Warning
            <button type="button" kbqTagRemove [tabIndex]="0">
                <i kbq-icon="kbq-xmark-s_16"></i>
            </button>
        </kbq-tag>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-wrap kbq-layout-gap-l kbq-layout-margin-5xl kbq-layout-align-center-center'
    }
})
export class TagFillAndStyleExample {
    colors = KbqComponentColors;
}
