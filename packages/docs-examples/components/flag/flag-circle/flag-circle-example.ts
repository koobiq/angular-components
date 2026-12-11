import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import * as flags1x1 from 'country-flag-icons/string/1x1';
import { KbqFlag } from '@koobiq/components/flag';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Circular flags
 */
@Component({
    selector: 'flag-circle-example',
    imports: [KbqFlag],
    template: `
        @for (country of countries(); track country.code) {
            <kbq-flag shape="circle" [label]="country.name" [svg]="country.svg" />
        }
    `,
    styles: `
        :host {
            font-size: 32px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-align-center-center kbq-layout-gap-m'
    }
})
export class FlagCircleExample {
    private readonly sanitizer = inject(DomSanitizer);

    private readonly countryCodes = ['AO', 'MY', 'UY'] as const;

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly countries = computed(() =>
        this.countryCodes.map((code, index) => ({
            code,
            name: this.t().circleCountries[index],
            svg: this.sanitizer.bypassSecurityTrustHtml(flags1x1[code])
        }))
    );
}
