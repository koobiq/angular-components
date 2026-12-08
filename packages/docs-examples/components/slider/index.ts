import { NgModule } from '@angular/core';
import { SliderAlignmentExample } from './slider-alignment/slider-alignment-example';
import { SliderColorCommitExample } from './slider-color-commit/slider-color-commit-example';
import { SliderCommitExample } from './slider-commit/slider-commit-example';
import { SliderCustomExample } from './slider-custom/slider-custom-example';
import { SliderDistanceExample } from './slider-distance/slider-distance-example';
import { SliderFillExample } from './slider-fill/slider-fill-example';
import { SliderFormsExample } from './slider-forms/slider-forms-example';
import { SliderInputExample } from './slider-input/slider-input-example';
import { SliderInputCompactExample } from './slider-input-compact/slider-input-compact-example';
import { SliderInvalidExample } from './slider-invalid/slider-invalid-example';
import { SliderKeyboardExample } from './slider-keyboard/slider-keyboard-example';
import { SliderLabelsExample } from './slider-labels/slider-labels-example';
import { SliderMarksExample } from './slider-marks/slider-marks-example';
import { SliderNonlinearScaleExample } from './slider-nonlinear-scale/slider-nonlinear-scale-example';
import { SliderOverviewExample } from './slider-overview/slider-overview-example';
import { SliderPresetsExample } from './slider-presets/slider-presets-example';
import { SliderPriceFilterExample } from './slider-price-filter/slider-price-filter-example';
import { SliderRangeExample } from './slider-range/slider-range-example';
import { SliderRangeOverviewExample } from './slider-range-overview/slider-range-overview-example';
import { SliderSettingsExample } from './slider-settings/slider-settings-example';
import { SliderStatesExample } from './slider-states/slider-states-example';
import { SliderStepExample } from './slider-step/slider-step-example';
import { SliderTooltipExample } from './slider-tooltip/slider-tooltip-example';
import { SliderVerticalExample } from './slider-vertical/slider-vertical-example';

export {
    SliderAlignmentExample,
    SliderColorCommitExample,
    SliderCommitExample,
    SliderCustomExample,
    SliderDistanceExample,
    SliderFillExample,
    SliderFormsExample,
    SliderInputCompactExample,
    SliderInputExample,
    SliderInvalidExample,
    SliderKeyboardExample,
    SliderLabelsExample,
    SliderMarksExample,
    SliderNonlinearScaleExample,
    SliderOverviewExample,
    SliderPresetsExample,
    SliderPriceFilterExample,
    SliderRangeExample,
    SliderRangeOverviewExample,
    SliderSettingsExample,
    SliderStatesExample,
    SliderStepExample,
    SliderTooltipExample,
    SliderVerticalExample
};
const EXAMPLES = [
    SliderOverviewExample,
    SliderSettingsExample,
    SliderStepExample,
    SliderStatesExample,
    SliderInvalidExample,
    SliderMarksExample,
    SliderPresetsExample,
    SliderNonlinearScaleExample,
    SliderPriceFilterExample,
    SliderRangeOverviewExample,
    SliderRangeExample,
    SliderDistanceExample,
    SliderVerticalExample,
    SliderFillExample,
    SliderTooltipExample,
    SliderAlignmentExample,
    SliderLabelsExample,
    SliderFormsExample,
    SliderInputExample,
    SliderInputCompactExample,
    SliderColorCommitExample,
    SliderCommitExample,
    SliderKeyboardExample,
    SliderCustomExample
];
@NgModule({ imports: EXAMPLES, exports: EXAMPLES })
export class SliderExamplesModule {}
