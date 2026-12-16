import { NgModule } from '@angular/core';
import { KbqVisual } from './visual';

/** Re-exports standalone `KbqVisual`. Prefer importing `KbqVisual`. */
@NgModule({
    imports: [KbqVisual],
    exports: [KbqVisual]
})
export class KbqVisualModule {}
