import { CdkScrollable } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { isActive, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { KbqHighlightModule } from '@koobiq/components/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqInputModule } from '@koobiq/components/input';
import { KbqList, KbqListItem } from '@koobiq/components/list';
import { KbqScrollbar } from '@koobiq/components/scrollbar';
import { docsGetItems, DocsStructureItemId } from '../../../apps/docs/src/app/structure';
import { DevThemeToggle } from '../theme-toggle';
import { devAppNames } from './routes';

const docsNames = new Map<string, string>(docsGetItems().map(({ id, name }) => [id, name.en]));
const devAppEntries = devAppNames.map((path) => ({
    path,
    label:
        docsNames.get(path === 'flex-layout' ? DocsStructureItemId.LayoutFlex : path) ??
        path
            .split('-')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ')
}));

/**
 * Navigation shell over the sibling dev apps: every one of them is a lazy route, so this catalogue
 * covers whatever those apps cover and cannot drift from them.
 *
 * Deliberately not `ViewEncapsulation.None`, and deliberately `dev-all`-prefixed: the routed apps
 * ship global stylesheets that target `dev-app`, `.dev-shell`, `.dev-sidebar` and `.dev-container`,
 * and would otherwise restyle this shell.
 */
@Component({
    selector: 'dev-all',
    imports: [
        FormsModule,
        RouterOutlet,
        RouterLink,
        RouterLinkActive,
        CdkScrollable,
        KbqInputModule,
        KbqIconModule,
        KbqHighlightModule,
        KbqList,
        KbqListItem,
        KbqScrollbar,
        DevThemeToggle
    ],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevAllApp {
    protected readonly isMotionPage = isActive('/motion', inject(Router), { paths: 'exact' });
    protected readonly searchQuery = signal<string | null>('');
    protected readonly normalizedSearchQuery = computed(() => (this.searchQuery()?.trim() ?? '').replaceAll('-', ' '));
    protected readonly filteredApps = computed(() => {
        const query = this.normalizedSearchQuery().toLowerCase();

        return query
            ? devAppEntries.filter(
                  ({ path, label }) => label.toLowerCase().includes(query) || path.replaceAll('-', ' ').includes(query)
              )
            : devAppEntries;
    });
}
