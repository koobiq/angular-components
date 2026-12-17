import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import * as flags3x2 from 'country-flag-icons/string/3x2';
import { KbqFlag } from '@koobiq/components/flag';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Flag overview
 */
@Component({
    selector: 'flag-overview-example',
    imports: [KbqFlag],
    template: `
        <div class="kbq-layout-row kbq-layout-wrap kbq-layout-align-center-center kbq-layout-gap-m example-flag-grid">
            @for (country of countries(); track country.name) {
                <kbq-flag [label]="country.name" [svg]="country.svg" />
            }
        </div>
    `,
    styles: `
        .example-flag-grid {
            font-size: 32px;
            max-width: 320px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-m'
    }
})
export class FlagOverviewExample {
    private readonly sanitizer = inject(DomSanitizer);

    // A mix of flags, including several that are prone to blending into light or dark backgrounds.
    // Subdivision codes are exported with underscores (GB-ENG → GB_ENG).
    private readonly countryCodes = [
        'BR',
        'BG',
        'ID',
        'MF',
        'UY',
        'YT',
        'PK',
        'IL',
        'GB_ENG',
        'FI',
        'BE',
        'CW',
        'KR'
    ] as const;

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly countries = computed(() =>
        this.countryCodes.map((code, index) => ({
            code,
            name: this.t().overviewCountries[index],
            svg: this.sanitizer.bypassSecurityTrustHtml(flags3x2[code])
        }))
    );
}
