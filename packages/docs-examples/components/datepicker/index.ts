import { NgModule } from '@angular/core';
import { DatepickerAndTimepickerExample } from './datepicker-and-timepicker/datepicker-and-timepicker-example';
import { DatepickerInactiveExample } from './datepicker-inactive/datepicker-inactive-example';
import { DatepickerMinimaxExample } from './datepicker-minimax/datepicker-minimax-example';
import { DatepickerOverviewExample } from './datepicker-overview/datepicker-overview-example';
import { DatepickerRangeExample } from './datepicker-range/datepicker-range-example';
import { DatepickerReadonlyExample } from './datepicker-readonly/datepicker-readonly-example';
import { DatepickerRequiredExample } from './datepicker-required/datepicker-required-example';

export {
    DatepickerAndTimepickerExample,
    DatepickerInactiveExample,
    DatepickerMinimaxExample,
    DatepickerOverviewExample,
    DatepickerRangeExample,
    DatepickerReadonlyExample,
    DatepickerRequiredExample
};

const EXAMPLES = [
    DatepickerAndTimepickerExample,
    DatepickerInactiveExample,
    DatepickerOverviewExample,
    DatepickerReadonlyExample,
    DatepickerRequiredExample,
    DatepickerMinimaxExample,
    DatepickerRangeExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class DatepickerExamplesModule {}
