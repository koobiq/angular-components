import { NgModule } from '@angular/core';
import { TimepickerFieldValidationExample } from './timepicker-field-validation/timepicker-field-validation-example';
import { TimepickerOverviewExample } from './timepicker-overview/timepicker-overview-example';
import { TimepickerReadonlyExample } from './timepicker-readonly/timepicker-readonly-example';
import { TimepickerVariationsExample } from './timepicker-variations/timepicker-variations-example';

export {
    TimepickerFieldValidationExample,
    TimepickerOverviewExample,
    TimepickerReadonlyExample,
    TimepickerVariationsExample
};

const EXAMPLES = [
    TimepickerVariationsExample,
    TimepickerOverviewExample,
    TimepickerFieldValidationExample,
    TimepickerReadonlyExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class TimepickerExamplesModule {}
