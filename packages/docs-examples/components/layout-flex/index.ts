import { NgModule } from '@angular/core';
import { LayoutFlexPlaygroundExample } from './layout-flex-playground/layout-flex-playground-example';

export { LayoutFlexPlaygroundExample };

@NgModule({
    imports: [LayoutFlexPlaygroundExample],
    exports: [LayoutFlexPlaygroundExample]
})
export class FlexLayoutExamplesModule {}
