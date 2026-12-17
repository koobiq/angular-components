import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqVisual, kbqVisualProvider } from '@koobiq/components/visual';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Visual sizes
 */
@Component({
    selector: 'visual-sizes-example',
    imports: [KbqVisual],
    template: `
        <kbq-visual name="403_192" sizes="80px" [alt]="t().alt" />
    `,
    styles: `
        :host {
            kbq-visual {
                inline-size: 80px;
            }
        }
    `,
    providers: [kbqVisualProvider({ basePath: 'https://koobiq.io/assets/images' })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'layout-margin-5xl layout-align-center-center layout-row'
    }
})
export class VisualSizesExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
