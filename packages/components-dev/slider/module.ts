import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SliderExamplesModule } from 'packages/docs-examples/components/slider';
import { DevThemeToggle } from '../theme-toggle';
import { DevInputSliderVariants } from './input-slider-variants';

@Component({
    selector: 'dev-examples',
    imports: [SliderExamplesModule, DevInputSliderVariants],
    template: `
        <h2>Overview</h2>
        <slider-overview-example />
        <h2>Scan settings</h2>
        <slider-settings-example />
        <h2>Step and bounds</h2>
        <slider-step-example />
        <h2>States</h2>
        <slider-states-example />
        <h2>Invalid</h2>
        <slider-invalid-example />
        <h2>Marks</h2>
        <slider-marks-example />
        <slider-presets-example />
        <slider-nonlinear-scale-example />
        <slider-price-filter-example />
        <h2>Range</h2>
        <slider-range-overview-example />
        <h2>Thumb collision behavior</h2>
        <slider-range-example />
        <h2>Minimum distance</h2>
        <slider-distance-example />
        <h2>Vertical</h2>
        <slider-vertical-example />
        <h2>Fill</h2>
        <slider-fill-example />
        <h2>Commit a color change</h2>
        <slider-color-commit-example />
        <h2>Map zoom</h2>
        <slider-commit-example />
        <h2>Tooltip</h2>
        <slider-tooltip-example />
        <h2>Alignment</h2>
        <slider-alignment-example />
        <h2>Labels</h2>
        <slider-labels-example />
        <h2>Forms</h2>
        <slider-forms-example />
        <h2>Input slider</h2>
        <slider-input-example />
        <slider-input-compact-example />
        <h2 id="input-slider-variants">Варианты Input Slider</h2>
        <dev-input-slider-variants />
        <h2>Reversed scale</h2>
        <slider-keyboard-example />
        <h2>Custom styles</h2>
        <slider-custom-example />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class DevDocsExamples {}

@Component({
    selector: 'dev-app',
    imports: [DevDocsExamples, DevThemeToggle],
    template: `
        <dev-theme-toggle />
        <main style="max-width: 640px; margin: 40px auto; padding: 24px">
            <h1>Slider</h1>
            <dev-examples />
        </main>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DevApp {}
