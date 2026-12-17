import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { hasFlag } from 'country-flag-icons';
import * as flags3x2 from 'country-flag-icons/string/3x2';
import { KbqFlag, type KbqFlagShadow } from '@koobiq/components/flag';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const flags: Record<string, string> = flags3x2;

/**
 * @title Fallback for a missing flag
 */
@Component({
    selector: 'flag-fallback-example',
    imports: [KbqFlag],
    template: `
        @for (country of countries(); track country.name) {
            <span>
                <kbq-flag decorative [empty]="!country.svg && !country.custom" [shadow]="country.shadow ?? 'inset'">
                    @if (country.svg) {
                        <span class="kbq-layout-fill kbq-layout-row" [innerHTML]="country.svg"></span>
                    } @else if (country.custom) {
                        <span class="kbq-layout-fill kbq-layout-row kbq-layout-align-center-center">
                            {{ country.custom }}
                        </span>
                    }
                </kbq-flag>
                {{ country.name }}
            </span>
        }
    `,
    styles: `
        .kbq-flag {
            height: 12px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-align-center-center kbq-layout-gap-l'
    }
})
export class FlagFallbackExample {
    private readonly sanitizer = inject(DomSanitizer);

    // "GND", "KRK" and "WA" are not real ISO codes. `hasFlag` guards the lookup — Gondor projects a
    // custom glyph, the rest render a neutral placeholder.
    private readonly countriesMeta = [
        { code: 'AL' },
        { code: 'GND', custom: '🏇', shadow: 'none' as KbqFlagShadow },
        { code: 'KRK' },
        { code: 'PE' },
        { code: 'WA' }
    ];

    protected readonly t = injectTranslation(TRANSLATIONS);
    protected readonly countries = computed(() =>
        this.countriesMeta.map((meta, index) => ({
            ...meta,
            name: this.t().fallbackCountries[index],
            svg: hasFlag(meta.code) ? this.sanitizer.bypassSecurityTrustHtml(flags[meta.code]!) : null
        }))
    );
}
