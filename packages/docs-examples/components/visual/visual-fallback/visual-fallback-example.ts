import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqVisual, KbqVisualFallback, kbqVisualProvider } from '@koobiq/components/visual';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Visual fallback
 */
@Component({
    selector: 'visual-fallback-example',
    imports: [KbqVisual, KbqVisualFallback],
    template: `
        <kbq-visual name="empty_192" [alt]="t().alt">
            <ng-template kbqVisualFallback>
                {{ t().placeholder }}
            </ng-template>
        </kbq-visual>
    `,
    providers: [kbqVisualProvider({ basePath: 'https://koobiq.io/assets/missing' })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'layout-margin-5xl layout-align-center-center layout-row'
    }
})
export class VisualFallbackExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
