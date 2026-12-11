import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Direction, KbqSplitterModule } from '@koobiq/components/splitter/deprecated';

/**
 * @title Basic Splitter
 * @deprecated Will be removed in 22.0.0.
 */
@Component({
    selector: 'dev-deprecated-splitter-vertical-example',
    imports: [
        KbqSplitterModule
    ],
    template: `
        <kbq-splitter [direction]="direction.Vertical">
            <div class="kbq-splitter-area_fixed-height" kbq-splitter-area>first (with min-height)</div>
            <div class="kbq-flex" kbq-splitter-area>second</div>
            <div kbq-splitter-area>third</div>
        </kbq-splitter>
    `,
    styles: `
        kbq-splitter {
            display: flex;
            border: 1px solid black;
            height: 400px;
            margin: 2px;
        }

        .kbq-splitter-area_fixed-height {
            min-height: 100px;
        }

        div[kbq-splitter-area] {
            background: #c5c0c0;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevDeprecatedSplitterVerticalExample {
    direction = Direction;
}
