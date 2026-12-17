import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { AD } from 'country-flag-icons/string/3x2';
import { KbqFlag } from '@koobiq/components/flag';

type FlagSizeItem = {
    width: number;
    height: number;
    /** Typography level (see `_typography.scss`) the size is meant to sit next to. */
    typography: string;
    label: string;
};

/**
 * @title Integer flag sizes
 */
@Component({
    selector: 'flag-sizes-example',
    imports: [KbqFlag],
    template: `
        @for (item of sizes; track $index) {
            <div class="kbq-layout-row kbq-layout-align-start-center kbq-layout-gap-s" style="width: 200px">
                <kbq-flag decorative [style.width.px]="item.width" [style.height.px]="item.height" [svg]="flag" />
                <span [class]="item.typography">{{ item.label }} {{ item.width }}×{{ item.height }}</span>
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'kbq-layout-column kbq-layout-align-center-center kbq-layout-gap-m'
    }
})
export class FlagSizesExample {
    protected readonly flag = inject(DomSanitizer).bypassSecurityTrustHtml(AD);

    // Dimensions are multiples of a pixel so the flag edges stay crisp, and match the typography
    // level each size is meant to sit next to.
    protected readonly sizes: FlagSizeItem[] = [
        { width: 24, height: 16, typography: 'kbq-subheading', label: 'Subheading' },
        { width: 21, height: 14, typography: 'kbq-subheading', label: 'Subheading' },
        { width: 18, height: 12, typography: 'kbq-text-normal', label: 'Text Normal' },
        { width: 15, height: 10, typography: 'kbq-text-normal', label: 'Text Normal' },
        { width: 15, height: 10, typography: 'kbq-text-compact', label: 'Text Compact' },
        { width: 12, height: 8, typography: 'kbq-text-compact', label: 'Text Compact' }
    ];
}
