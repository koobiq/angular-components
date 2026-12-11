import { ScrollingModule } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { countries } from 'country-flag-icons';
import * as flags3x2 from 'country-flag-icons/string/3x2';
import { KBQ_LOCALE_SERVICE } from '@koobiq/components/core';
import { KbqFlag } from '@koobiq/components/flag';
import { KbqFormFieldModule } from '@koobiq/components/form-field';
import { KbqSelectModule } from '@koobiq/components/select';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

const flags: Record<string, string> = flags3x2;

const getCountryName = (regionNames: Intl.DisplayNames, code: string): string => {
    try {
        return regionNames.of(code) ?? code;
    } catch {
        // Subdivision / special codes (e.g. GB-ENG, EU) aren't valid ISO regions for Intl.DisplayNames.
        return code;
    }
};

type Country = { code: string; name: string; svg: SafeHtml };

/**
 * @title Flags in a select
 */
@Component({
    selector: 'flag-aspect-ratio-example',
    imports: [ReactiveFormsModule, ScrollingModule, KbqFormFieldModule, KbqSelectModule, KbqFlag],
    template: `
        <kbq-form-field>
            <kbq-flag
                kbqPrefix
                decorative
                class="example-flag-prefix kbq-layout-margin-left-s kbq-layout-margin-right-s"
                [svg]="control.value?.svg"
            />
            <kbq-select
                panelWidth="auto"
                [placeholder]="t().selectCountry"
                [formControl]="control"
                [compareWith]="compareWith"
            >
                @for (country of countries(); track country) {
                    <kbq-option [value]="country">
                        <kbq-flag decorative class="example-flag-option" [svg]="country.svg" />
                        {{ country.name }}
                    </kbq-option>
                }
            </kbq-select>
        </kbq-form-field>
    `,
    styles: `
        .kbq-form-field {
            width: 320px;
            --kbq-form-field-size-addon-width: 18px;
        }

        /* Match the prefix flag to the flag shown inside the options (18×12 at the default 3:2). */
        .example-flag-prefix,
        .example-flag-option {
            height: 12px;
        }

        .example-flag-option {
            margin-right: var(--kbq-size-xs);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-align-center-center kbq-layout-padding-l'
    }
})
export class FlagAspectRatioExample {
    private readonly sanitizer = inject(DomSanitizer);
    private readonly localeService = inject(KBQ_LOCALE_SERVICE, { optional: true });

    protected readonly t = injectTranslation(TRANSLATIONS);

    // Every flag exported from country-flag-icons, resolved to a country name for display.
    // Subdivision codes are exported with underscores (GB-ENG → GB_ENG).
    protected readonly countries = computed<Country[]>(() => {
        const regionNames = new Intl.DisplayNames([this.localeService?.localeId() ?? 'en'], { type: 'region' });

        return countries
            .map((code) => ({
                code,
                name: getCountryName(regionNames, code),
                svg: this.sanitizer.bypassSecurityTrustHtml(flags[code.replace(/-/g, '_')] ?? '')
            }))
            .sort((a, b) => a.name.localeCompare(b.name));
    });
    protected readonly control = new FormControl<Country | null>(this.countries()[0] ?? null);

    protected readonly compareWith = (a: Country | null, b: Country | null) => a?.code === b?.code;
}
