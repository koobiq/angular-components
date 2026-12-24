import { A11yModule } from '@angular/cdk/a11y';
import { CdkObserveContent } from '@angular/cdk/observers';
import { PortalModule } from '@angular/cdk/portal';
import { CdkScrollableModule } from '@angular/cdk/scrolling';
import { NgModule } from '@angular/core';
import { KbqIconModule } from '@koobiq/components/icon';
import { KbqToolTipModule } from '@koobiq/components/tooltip';
import { KbqTab } from './tab.component';
import { KbqTabAction } from './tab-action.directive';
import { KbqTabBody, KbqTabBodyPortal } from './tab-body.component';
import { KbqTabContent } from './tab-content.directive';
import {
    KbqAlignTabsCenterCssStyler,
    KbqAlignTabsEndCssStyler,
    KbqStretchTabsCssStyler,
    KbqTabGroup,
    KbqVerticalTabsCssStyler
} from './tab-group.component';
import { KbqTabHeader } from './tab-header.component';
import { KbqTabLabel } from './tab-label.directive';
import { KbqTabLabelWrapper } from './tab-label-wrapper.directive';
import { KbqTabLink, KbqTabNavBar, KbqTabNavPanel } from './tab-nav-bar';

const STANDALONE_COMPONENTS = [
    KbqTabNavBar,
    KbqTabLink,
    KbqTabNavPanel
];

const COMPONENTS = [
    KbqTabGroup,
    KbqTabLabel,
    KbqTabAction,
    KbqTab,
    KbqTabLabelWrapper,
    KbqTabBody,
    KbqTabBodyPortal,
    KbqTabHeader,
    KbqTabContent,
    KbqAlignTabsCenterCssStyler,
    KbqAlignTabsEndCssStyler,
    KbqStretchTabsCssStyler,
    KbqVerticalTabsCssStyler
];

@NgModule({
    imports: [
        PortalModule,
        A11yModule,
        CdkScrollableModule,
        KbqIconModule,
        KbqToolTipModule,
        CdkObserveContent,
        ...STANDALONE_COMPONENTS,
        ...COMPONENTS
    ],
    exports: [
        ...COMPONENTS,
        ...STANDALONE_COMPONENTS
    ]
})
export class KbqTabsModule {}
