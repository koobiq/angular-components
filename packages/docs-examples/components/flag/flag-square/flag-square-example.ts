import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import * as flags1x1 from 'country-flag-icons/string/1x1';
import { KbqFlag } from '@koobiq/components/flag';

/**
 * @title Square flags
 */
@Component({
    selector: 'flag-square-example',
    imports: [KbqFlag],
    template: `
        @for (country of countries; track country.code) {
            <kbq-flag shape="square" [label]="country.name" [svg]="country.svg" />
        }
    `,
    styles: `
        :host {
            font-size: 64px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-align-center-center kbq-layout-gap-l'
    }
})
export class FlagSquareExample {
    private readonly sanitizer = inject(DomSanitizer);
    protected readonly countries = (
        [
            { code: 'EU', name: 'European Union' },
            { code: 'NO', name: 'Norway' },
            { code: 'KR', name: 'South Korea' },
            { code: 'RU', name: 'Russia' }
        ] as const
    ).map((country) => ({ ...country, svg: this.sanitizer.bypassSecurityTrustHtml(flags1x1[country.code]) }));
}
