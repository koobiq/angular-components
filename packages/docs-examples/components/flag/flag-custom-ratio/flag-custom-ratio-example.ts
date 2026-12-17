import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { CA } from 'country-flag-icons/string/3x2';
import { KbqFlag } from '@koobiq/components/flag';

/**
 * @title Custom aspect ratio
 */
@Component({
    selector: 'flag-custom-ratio-example',
    imports: [KbqFlag],
    template: `
        <div class="kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-s">
            <kbq-flag decorative [svg]="flag" />
            <span class="kbq-text-compact">3:2 — default</span>
        </div>
        <div class="kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-s">
            <kbq-flag decorative aspectRatio="4 / 3" [svg]="flag" />
            <span class="kbq-text-compact">4:3</span>
        </div>
        <div class="kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-s">
            <kbq-flag decorative aspectRatio="1 / 1" [svg]="flag" />
            <span class="kbq-text-compact">1:1</span>
        </div>
    `,
    styles: `
        .kbq-flag {
            font-size: 48px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-row kbq-layout-align-center-center kbq-layout-gap-xxl kbq-layout-padding-l'
    }
})
export class FlagCustomRatioExample {
    // The box keeps the flag cropped to the ratio it is given, so a source of any ratio fills it.
    protected readonly flag = inject(DomSanitizer).bypassSecurityTrustHtml(CA);
}
