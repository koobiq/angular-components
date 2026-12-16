import { NgModule } from '@angular/core';
import { VisualOverviewExample } from './visual-overview/visual-overview-example';
import { VisualSizesExample } from './visual-sizes/visual-sizes-example';
import { VisualStaticThemeExample } from './visual-static-theme/visual-static-theme-example';

export { VisualOverviewExample, VisualSizesExample, VisualStaticThemeExample };

const EXAMPLES = [VisualOverviewExample, VisualSizesExample, VisualStaticThemeExample];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class VisualExamplesModule {}
