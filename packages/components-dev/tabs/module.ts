import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { KbqButtonModule } from '@koobiq/components/button';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqPopoverModule } from '@koobiq/components/popover';
import { type KbqTabChangeEvent, KbqTabsModule } from '@koobiq/components/tabs';
import {
    TabsActionbarExample,
    TabsAddTabExample,
    TabsAddTabVerticalExample,
    TabsLongShortTextExample,
    TabsMinWidthExample,
    TabsUnderlinedExample,
    TabsVerticalExample
} from 'packages/docs-examples/components/tabs';
import { DevThemeToggle } from '../theme-toggle';

@Component({
    selector: 'dev-examples',
    imports: [
        TabsVerticalExample,
        TabsUnderlinedExample,
        TabsActionbarExample,
        TabsAddTabExample,
        TabsAddTabVerticalExample,
        TabsLongShortTextExample,
        TabsMinWidthExample
    ],
    template: `
        <tabs-vertical-example />
        <hr />
        <tabs-underlined-example />
        <hr />
        <tabs-actionbar-example />
        <hr />
        <tabs-add-tab-example />
        <hr />
        <tabs-add-tab-vertical-example />
        <hr />
        <tabs-long-short-text-example />
        <hr />
        <tabs-min-width-example />
        <hr />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevDocsExamples {}

@Component({
    selector: 'dev-app',
    imports: [
        KbqIconModule,
        KbqTabsModule,
        KbqPopoverModule,
        KbqButtonModule,
        DevDocsExamples,
        DevThemeToggle
    ],
    templateUrl: './template.html',
    styleUrl: './styles.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DevApp {
    readonly tabs = new Array(50).fill(0).map((_, index) => `Tab ${index}`);
    readonly links = new Array(10).fill(0).map((_, index) => `Link ${index}`);
    activeLink = this.links[2];
    readonly tabsWithIcons = [
        { tabId: 'files', icon: 'kbq-folder-open_16' },
        { tabId: 'settings', icon: 'kbq-gear_16' },
        { tabId: 'tasks', icon: 'kbq-bars-horizontal_16' }
    ];
    selectedTabIndex?: number;
    readonly dashboards = new Array(2).fill(0).map((_, index) => `Dashboard ${index}`);
    activeDashboard = this.dashboards[0];

    selectedTabChange(event: KbqTabChangeEvent): void {
        console.log('selectedTabChange Event:', event);
    }

    createDashboard(): void {
        this.dashboards.push(`Dashboard ${this.dashboards.length + 1}`);
        this.activeDashboard = this.dashboards[this.dashboards.length - 1];
    }
}
