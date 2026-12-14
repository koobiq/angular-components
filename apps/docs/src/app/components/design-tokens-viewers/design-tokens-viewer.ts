import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { KbqSidepanelService } from '@koobiq/components/sidepanel';
import { KbqTabsModule } from '@koobiq/components/tabs';
import type { DocsLocale } from 'src/app/constants/locale';
import { DOCS_TRANSLATIONS } from 'src/app/services/i18n';
import { DocsStructureTokensTab } from '../../structure';
import { DocsComponentViewerComponent } from '../component-viewer/component-viewer.component';
import { DocsRegisterHeaderDirective } from '../register-header/register-header.directive';

@Component({
    selector: 'docs-component-viewer',
    imports: [
        KbqTabsModule,
        RouterOutlet,
        RouterLink,
        RouterLinkActive,
        DocsRegisterHeaderDirective
    ],
    template: `
        <div class="docs-component-header">
            <h1 class="docs-component-name" docsRegisterHeader data-docsearch-lvl1>
                {{ t('designTokens') }}
            </h1>
            <div class="docs-component-navbar kbq-layout-padding-top-s">
                <nav kbqTabNavBar [tabNavPanel]="tabNavPanel">
                    @for (link of links; track link) {
                        <a kbqTabLink routerLinkActive="kbq-selected" [routerLink]="link.value">
                            {{ link.title[locale()] }}
                        </a>
                    }
                </nav>
            </div>
        </div>

        <div #tabNavPanel="kbqTabNavPanel" kbqTabNavPanel>
            <router-outlet />
        </div>
    `,
    styleUrl: '../component-viewer/component-viewer.scss',
    providers: [KbqSidepanelService],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'docs-component-viewer',
        role: 'main',
        '[attr.data-docsearch-lvl0]': 'searchGroup()'
    }
})
export class DocsDesignTokensViewer extends DocsComponentViewerComponent {
    readonly links: Array<{ title: Record<DocsLocale, string>; value: string }> = [
        { title: DOCS_TRANSLATIONS.tokensTabColors, value: DocsStructureTokensTab.Colors },
        { title: DOCS_TRANSLATIONS.tokensTabTypography, value: DocsStructureTokensTab.Typography },
        { title: DOCS_TRANSLATIONS.tokensTabShadows, value: DocsStructureTokensTab.Shadows },
        { title: DOCS_TRANSLATIONS.tokensTabBorderRadius, value: DocsStructureTokensTab.BorderRadius },
        { title: DOCS_TRANSLATIONS.tokensTabSizes, value: DocsStructureTokensTab.Sizes },
        { title: DOCS_TRANSLATIONS.tokensTabMotion, value: DocsStructureTokensTab.Motion },
        { title: DOCS_TRANSLATIONS.tokensTabPalette, value: DocsStructureTokensTab.Palette },
        { title: DOCS_TRANSLATIONS.tokensTabSemantic, value: DocsStructureTokensTab.Semantic }
    ];
}
