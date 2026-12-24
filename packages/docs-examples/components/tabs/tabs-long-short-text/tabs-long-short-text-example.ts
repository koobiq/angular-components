import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { PopUpPlacements } from '@koobiq/components/core';
import { KbqTabsModule } from '@koobiq/components/tabs';
import { KbqTitleModule } from '@koobiq/components/title';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tabs long and short text
 */
@Component({
    selector: 'tabs-long-short-text-example',
    imports: [KbqTabsModule, KbqTitleModule],
    template: `
        <div class="example-tabs-long-short-text kbq-layout-column kbq-layout-gap-l">
            <kbq-tab-group class="example-tabs-long-short-text__horizontal">
                <kbq-tab [label]="t().short">
                    <p>
                        In cryptography, a brute-force attack consists of an attacker submitting many passwords or
                        passphrases with the hope of eventually guessing correctly. The attacker systematically checks
                        all possible passwords and passphrases until the correct one is found.
                    </p>
                </kbq-tab>
                <kbq-tab [label]="t().long">
                    <p>
                        In cryptography, a brute-force attack consists of an attacker submitting many passwords or
                        passphrases with the hope of eventually guessing correctly. The attacker systematically checks
                        all possible passwords and passphrases until the correct one is found.
                    </p>
                </kbq-tab>
            </kbq-tab-group>

            <kbq-tab-group vertical>
                <kbq-tab>
                    <ng-template kbqTabLabel>
                        <div class="example-tab-label" kbq-title [kbqPlacement]="PopUpPlacements.Right">
                            {{ t().short }}
                        </div>
                    </ng-template>
                    <p>
                        In cryptography, a brute-force attack consists of an attacker submitting many passwords or
                        passphrases with the hope of eventually guessing correctly. The attacker systematically checks
                        all possible passwords and passphrases until the correct one is found.
                    </p>
                </kbq-tab>
                <kbq-tab>
                    <ng-template kbqTabLabel>
                        <div class="example-tab-label" kbq-title [kbqPlacement]="PopUpPlacements.Right">
                            {{ t().long }}
                        </div>
                    </ng-template>
                    <p>
                        In cryptography, a brute-force attack consists of an attacker submitting many passwords or
                        passphrases with the hope of eventually guessing correctly. The attacker systematically checks
                        all possible passwords and passphrases until the correct one is found.
                    </p>
                </kbq-tab>
            </kbq-tab-group>
        </div>
    `,
    styleUrl: 'tabs-long-short-text-example.css',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class TabsLongShortTextExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly PopUpPlacements = PopUpPlacements;
}
