import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tab action
 */
@Component({
    selector: 'tabs-tab-action-example',
    imports: [KbqTabsModule, KbqButtonModule],
    template: `
        <kbq-tab-group>
            <kbq-tab [label]="t().reports">
                <ng-template kbqTabAction>
                    <button type="button" kbq-button color="contrast" (click)="more(t().reports)">
                        {{ t().more }}
                    </button>
                </ng-template>
                {{ t().reports }}
            </kbq-tab>
            <kbq-tab [label]="t().archive">{{ t().archive }}</kbq-tab>
        </kbq-tab-group>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TabsTabActionExample {
    protected readonly t = injectTranslation(TRANSLATIONS);

    more(_tab: string): void {}
}
