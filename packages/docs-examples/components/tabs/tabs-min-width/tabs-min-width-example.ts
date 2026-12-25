import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tabs min width
 */
@Component({
    selector: 'tabs-min-width-example',
    imports: [KbqTabsModule],
    template: `
        <div class="example-tabs-min-width kbq-layout-column kbq-layout-gap-l">
            <kbq-tab-group class="example-tabs-min-width__group">
                @for (tab of tabs(); track tab) {
                    <kbq-tab [label]="tab">{{ tab }}</kbq-tab>
                }
            </kbq-tab-group>

            <kbq-tab-group class="example-tabs-min-width__group" underlined>
                @for (tab of tabs(); track tab) {
                    <kbq-tab [label]="tab">{{ tab }}</kbq-tab>
                }
            </kbq-tab-group>
        </div>
    `,
    styles: `
        .example-tabs-min-width .example-tabs-min-width__group[underlined] {
            --kbq-tabs-size-tab-item-min-width: 44px;
        }
        .example-tabs-min-width .example-tabs-min-width__group:not([underlined]) {
            --kbq-tabs-size-tab-item-min-width: 40px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TabsMinWidthExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly tabs = computed(() => [this.t().one, this.t().short, this.t().medium, this.t().long]);
}
