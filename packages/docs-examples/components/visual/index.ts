import { NgModule } from '@angular/core';
import { VisualOverviewExample } from './visual-overview/visual-overview-example';

export { VisualOverviewExample };

const EXAMPLES = [VisualOverviewExample];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class VisualExamplesModule {}
