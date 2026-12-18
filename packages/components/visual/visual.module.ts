import { NgModule } from '@angular/core';
import { KbqVisual, KbqVisualFallback } from './visual';

const COMPONENTS = [KbqVisual, KbqVisualFallback];

/** Re-exports standalone `KbqVisual`. Prefer importing `KbqVisual`. */
@NgModule({
    imports: COMPONENTS,
    exports: COMPONENTS
})
export class KbqVisualModule {}
