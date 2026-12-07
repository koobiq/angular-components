import { A11yModule } from '@angular/cdk/a11y';
import { PlatformModule } from '@angular/cdk/platform';
import { NgModule } from '@angular/core';
import { KbqBadge, KbqBadgeCaption } from './badge.component';

@NgModule({
    imports: [
        A11yModule,
        PlatformModule,
        KbqBadge,
        KbqBadgeCaption
    ],
    exports: [
        KbqBadge,
        KbqBadgeCaption
    ]
})
export class KbqBadgeModule {}
