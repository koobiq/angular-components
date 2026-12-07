import { A11yModule } from '@angular/cdk/a11y';
import { ObserversModule } from '@angular/cdk/observers';
import { PlatformModule } from '@angular/cdk/platform';
import { NgModule } from '@angular/core';
import { KbqButton } from './button.component';
import { KbqButtonDropdownTrigger } from './button.dropdown-trigger.directive';
import { KbqButtonGroup, KbqButtonGroupRoot } from './button-group';
import { KbqButtonPrefix, KbqButtonSuffix } from './button-slots';

@NgModule({
    imports: [
        A11yModule,
        PlatformModule,
        ObserversModule,
        KbqButtonDropdownTrigger,
        KbqButton,
        KbqButtonPrefix,
        KbqButtonSuffix,
        KbqButtonGroup,
        KbqButtonGroupRoot
    ],
    exports: [
        KbqButton,
        KbqButtonPrefix,
        KbqButtonSuffix,
        KbqButtonDropdownTrigger,
        KbqButtonGroup,
        KbqButtonGroupRoot
    ]
})
export class KbqButtonModule {}
