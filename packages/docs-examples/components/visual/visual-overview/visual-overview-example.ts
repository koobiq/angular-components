import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqVisual, kbqVisualProvider } from '@koobiq/components/visual';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Visual overview
 */
@Component({
    selector: 'visual-overview-example',
    imports: [KbqVisual],
    template: `
        <kbq-visual name="empty_192" [alt]="t().alt" />
    `,
    providers: [kbqVisualProvider({ basePath: 'https://koobiq.io/assets/images' })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'layout-margin-5xl layout-align-center-center layout-row'
    }
})
export class VisualOverviewExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
