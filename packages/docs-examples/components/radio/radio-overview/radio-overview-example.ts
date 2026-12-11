import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqRadioModule } from '@koobiq/components/radio';

/**
 * @title Radio size
 */
@Component({
    selector: 'radio-overview-example',
    imports: [
        KbqRadioModule
    ],
    template: `
        <div class="kbq-text-big kbq-layout-wrap">
            <div class="kbq-layout-row kbq-layout-wrap" style="gap: 24px">
                <div class="example-radio-group">
                    <div id="radio-overview-normal-label" class="kbq-layout-margin-bottom-m kbq-form__label">
                        Normal
                    </div>
                    <kbq-radio-group aria-labelledby="radio-overview-normal-label">
                        <kbq-radio-button value="option_1" [checked]="true">William Anderson</kbq-radio-button>

                        <kbq-radio-button value="option_2">James Peterson</kbq-radio-button>

                        <kbq-radio-button value="option_3">Alexander Brown</kbq-radio-button>

                        <kbq-radio-button value="option_4">Benjamin Collins</kbq-radio-button>

                        <kbq-radio-button value="option_5">Nicholas Cooper</kbq-radio-button>
                    </kbq-radio-group>
                </div>
                <div class="example-radio-group">
                    <div id="radio-overview-big-label" class="kbq-layout-margin-bottom-m kbq-form__label">Big</div>
                    <kbq-radio-group aria-labelledby="radio-overview-big-label" [big]="true">
                        <kbq-radio-button value="option_1" [checked]="true">William Anderson</kbq-radio-button>

                        <kbq-radio-button value="option_2">James Peterson</kbq-radio-button>

                        <kbq-radio-button value="option_3">Alexander Brown</kbq-radio-button>

                        <kbq-radio-button value="option_4">Benjamin Collins</kbq-radio-button>

                        <kbq-radio-button value="option_5">Nicholas Cooper</kbq-radio-button>
                    </kbq-radio-group>
                </div>
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class RadioOverviewExample {}
