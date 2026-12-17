import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqComponentColors } from '@koobiq/components/core';
import { KbqDivider } from '@koobiq/components/divider';
import { KbqLink } from '@koobiq/components/link';
import { KbqTableModule } from '@koobiq/components/table';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Tooltip extended
 */
@Component({
    selector: 'tooltip-extended-example',
    imports: [
        KbqButtonModule,
        KbqToolTipModule,
        KbqDivider,
        KbqTableModule,
        KbqLink,
        NgOptimizedImage
    ],
    template: `
        <p class="kbq-layout-margin-no-top kbq-layout-margin-no-bottom">
            A low Earth orbit (LEO) is an
            <a
                kbqLink
                href="https://en.wikipedia.org/wiki/Geocentric_orbit"
                kbqTooltipClass="example__custom-tooltip"
                [kbqTooltip]="tooltipContent"
                [kbqTooltipArrow]="true"
                [kbqTooltipColor]="extendedTooltipPreferredColor"
            >
                orbit around
            </a>
            Earth with a period of 128 minutes or less (making at least 11.25 orbits per day) and an eccentricity less
            than 0.25. Most of the artificial objects in outer space are in LEO, peaking in number at an altitude around
            800 km (500 mi), while the farthest in LEO, before medium Earth orbit (MEO), have an altitude of 2,000
            kilometers, about one-third of the radius of Earth and near the beginning of the inner Van Allen radiation
            belt.
        </p>

        <button
            kbq-button
            type="button"
            kbqTooltipClass="example__custom-extended-tooltip"
            [kbqTooltip]="tableContent"
            [kbqTooltipColor]="extendedTooltipPreferredColor"
        >
            Table Data
        </button>

        <ng-template #tooltipContent>
            <img
                class="example__custom-tooltip-img"
                ngSrc="./assets/images/tooltip/tooltip-example.webp"
                srcset="./assets/images/tooltip/tooltip-example@2x.webp 2x"
                width="296"
                height="222"
                alt="tooltip-example"
            />
            <div>
                A geocentric orbit, also known as an Earth-centered orbit, is the curved trajectory of an object, such
                as the Moon or thousands of artificial satellites and debris, around the planet Earth.
            </div>
        </ng-template>

        <ng-template #tableContent>
            <div
                class="kbq-layout-row kbq-layout-gap-xs kbq-layout-padding-top-m kbq-layout-padding-bottom-s kbq-layout-padding-left-l kbq-layout-padding-right-l"
            >
                <span class="kbq-text-normal-strong">{{ t().confidence }}</span>
                <span class="kbq-mono-normal" style="color: var(--kbq-foreground-warning)">0,0001</span>
            </div>
            <kbq-divider />
            <table kbq-table class="kbq-layout-padding-bottom-l">
                <thead>
                    <tr>
                        <th class="kbq-layout-padding-left-l">{{ t().incidentType }}</th>
                        <th>{{ t().detected }}</th>
                        <th class="kbq-layout-padding-right-l">{{ t().updated }}</th>
                    </tr>
                </thead>
                <tbody>
                    @for (row of data(); track $index) {
                        <tr>
                            <td class="kbq-layout-padding-left-l">{{ row.type }}</td>
                            <td class="kbq-tabular-normal">{{ row.detected }}</td>
                            <td class="kbq-tabular-normal kbq-layout-padding-right-l">{{ row.updated }}</td>
                        </tr>
                    }
                </tbody>
            </table>
        </ng-template>
    `,
    styles: `
        ::ng-deep .example__custom-tooltip.kbq-tooltip {
            --kbq-tooltip-size-max-width: 320px;
            width: 320px;
        }

        ::ng-deep .example__custom-tooltip-img {
            border-radius: var(--kbq-size-xxs);
            background: #000101;
            min-width: 296px;
            min-height: 222px;
        }

        ::ng-deep .example__custom-extended-tooltip.kbq-tooltip {
            --kbq-tooltip-size-max-width: 480px;
            --kbq-tooltip-size-padding-vertical: 0;
            --kbq-tooltip-size-padding-horizontal: 0;
            width: 480px;
        }

        table {
            width: 100%;
        }

        tr > td {
            font-variant-numeric: slashed-zero;

            &:first-child {
                width: 45%;
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-margin-5xl kbq-layout-column kbq-layout-align-center-start kbq-layout-gap-l'
    }
})
export class TooltipExtendedExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly extendedTooltipPreferredColor = KbqComponentColors.ContrastFade;
    protected readonly data = computed(() => [
        {
            type: this.t().extendedTypes[0],
            detected: 'Feb 18, 15:30',
            updated: 'Feb 18, 15:33'
        },
        {
            type: this.t().extendedTypes[1],
            detected: 'Feb 18, 15:33',
            updated: 'Feb 18, 15:33'
        },
        {
            type: this.t().extendedTypes[2],
            detected: 'Feb 18, 15:33',
            updated: 'Feb 18, 15:33'
        },
        {
            type: this.t().extendedTypes[3],
            detected: 'Feb 18, 15:33',
            updated: 'Feb 18, 15:33'
        }
    ]);
}
