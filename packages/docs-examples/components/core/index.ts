import { NgModule } from '@angular/core';
import { ShortcutsWithModalExample } from './shortcuts-with-modal/shortcuts-with-modal-example';
import { ThemeCssVariablesExample } from './theme-css-variables/theme-css-variables-example';
import { ThemeStaticSelectionExample } from './theme-static-selection/theme-static-selection-example';

export { ShortcutsWithModalExample, ThemeCssVariablesExample, ThemeStaticSelectionExample };

const EXAMPLES = [ShortcutsWithModalExample, ThemeCssVariablesExample, ThemeStaticSelectionExample];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class ThemeExamplesModule {}
