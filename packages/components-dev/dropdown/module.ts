import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KbqButtonModule, KbqButtonStyles } from '@koobiq/components/button';
import { KbqComponentColors, KbqOptionModule } from '@koobiq/components/core';
import { KbqDividerModule } from '@koobiq/components/divider';
import { KbqDropdownModule } from '@koobiq/components/dropdown';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqLink } from '@koobiq/components/link';
import { KbqTitleModule } from '@koobiq/components/title';
import {
    DropdownDisabledExample,
    DropdownItemActionExample,
    DropdownItemBadgeExample,
    DropdownItemLinkExample,
    DropdownItemProgressExample,
    DropdownLazyloadDataExample,
    DropdownNavigationWrapExample,
    DropdownNestedExample,
    DropdownOpenByArrowDownExample,
    DropdownOverviewExample,
    DropdownRecursiveTemplateExample,
    DropdownSafeAreaExample,
    DropdownSlashMenuExample,
    DropdownWithFilterExample,
    DropdownWithFooterExample,
    DropdownXPositionExample
} from 'packages/docs-examples/components/dropdown';
import { DevThemeToggle } from '../theme-toggle';

@Component({
    selector: 'dev-examples',
    imports: [
        DropdownNestedExample,
        DropdownOverviewExample,
        DropdownNavigationWrapExample,
        DropdownDisabledExample,
        DropdownItemProgressExample,
        DropdownItemActionExample,
        DropdownItemBadgeExample,
        DropdownItemLinkExample,
        DropdownLazyloadDataExample,
        DropdownOpenByArrowDownExample,
        DropdownRecursiveTemplateExample,
        DropdownSafeAreaExample,
        DropdownSlashMenuExample,
        DropdownWithFilterExample,
        DropdownWithFooterExample,
        DropdownXPositionExample
    ],
    template: `
        <dropdown-slash-menu-example />
        <hr />

        <dropdown-with-footer-example />
        <hr />

        <dropdown-with-filter-example />
        <hr />

        <dropdown-nested-example />
        <hr />

        <dropdown-safe-area-example />
        <hr />

        <dropdown-disabled-example />
        <hr />

        <dropdown-item-progress-example />
        <hr />

        <dropdown-item-action-example />
        <hr />

        <dropdown-item-badge-example />
        <hr />

        <dropdown-item-link-example />
        <hr />

        <dropdown-lazyload-data-example />
        <hr />

        <dropdown-navigation-wrap-example />
        <hr />

        <dropdown-open-by-arrow-down-example />
        <hr />

        <dropdown-overview-example />
        <hr />

        <dropdown-recursive-template-example />
        <hr />

        <dropdown-x-position-example />
        <hr />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevDocsExamples {}

@Component({
    selector: 'dev-app',
    imports: [
        FormsModule,
        KbqLink,
        KbqIconModule,
        KbqButtonModule,
        KbqDropdownModule,
        KbqTitleModule,
        KbqDividerModule,
        KbqOptionModule,
        DevThemeToggle,
        DevDocsExamples
    ],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DevApp {
    colors = KbqComponentColors;
    styles = KbqButtonStyles;
    pools = [
        {
            id: 1,
            name: 'x',
            domains: [
                { id: 10, name: 'ax' },
                { id: 11, name: 'bx' }
            ]
        },
        {
            id: 2,
            name: 'y',
            domains: [
                { id: 20, name: 'ay' },
                { id: 21, name: 'by' }
            ]
        },
        {
            id: 3,
            name: 'z',
            domains: [
                { id: 30, name: 'az' },
                { id: 31, name: 'bz' }
            ]
        }
    ];
    someValue = 'Lazy Value';

    selectDomain(id: string): void {
        console.log('selected domain id', id);
    }
}
