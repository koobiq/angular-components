import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KbqVisual, kbqVisualProvider } from '@koobiq/components/visual';
import { injectTranslation } from '@koobiq/docs-examples/i18n';
import { TRANSLATIONS } from './l10n';

/**
 * @title Visual static theme
 */
@Component({
    selector: 'visual-static-theme-example',
    imports: [KbqVisual],
    template: `
        <kbq-visual name="empty_192" colorScheme="light" [alt]="t().alt" />
        <kbq-visual name="empty_192" colorScheme="dark" [alt]="t().alt" />
    `,
    providers: [kbqVisualProvider({ basePath: 'https://koobiq.io/assets/images' })],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'layout-row layout-align-center-center layout-gap-l layout-margin-5xl'
    }
})
export class VisualStaticThemeExample {
    protected readonly t = injectTranslation(TRANSLATIONS);
}
