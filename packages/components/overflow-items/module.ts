import { NgModule } from '@angular/core';
import { KbqOverflowItem, KbqOverflowItemCollapse, KbqOverflowItems, KbqOverflowItemsResult } from './overflow-items';

const COMPONENTS = [
    KbqOverflowItems,
    KbqOverflowItem,
    KbqOverflowItemCollapse,
    KbqOverflowItemsResult
];

@NgModule({
    imports: COMPONENTS,
    exports: COMPONENTS
})
export class KbqOverflowItemsModule {}
