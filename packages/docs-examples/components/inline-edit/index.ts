import { NgModule } from '@angular/core';
import { InlineEditContentAlignmentExample } from './inline-edit-content-alignment/inline-edit-content-alignment-example';
import { InlineEditControlsExample } from './inline-edit-controls/inline-edit-controls-example';
import { InlineEditCustomHandlerExample } from './inline-edit-custom-handler/inline-edit-custom-handler-example';
import { InlineEditCustomizedDesignExample } from './inline-edit-customized-design/inline-edit-customized-design-example';
import { InlineEditDateTimeExample } from './inline-edit-date-time/inline-edit-date-time-example';
import { InlineEditDisabledExample } from './inline-edit-disabled/inline-edit-disabled-example';
import { InlineEditEditableHeaderExample } from './inline-edit-editable-header/inline-edit-editable-header-example';
import { InlineEditHorizontalListExample } from './inline-edit-horizontal-list/inline-edit-horizontal-list-example';
import { InlineEditMenuExample } from './inline-edit-menu/inline-edit-menu-example';
import { InlineEditMixedListExample } from './inline-edit-mixed-list/inline-edit-mixed-list-example';
import { InlineEditOnCleanExample } from './inline-edit-on-clean/inline-edit-on-clean-example';
import { InlineEditOverviewExample } from './inline-edit-overview/inline-edit-overview-example';
import { InlineEditPresetAsyncExample } from './inline-edit-preset-async/inline-edit-preset-async-example';
import { InlineEditPresetsExample } from './inline-edit-presets/inline-edit-presets-example';
import { InlineEditSaveErrorExample } from './inline-edit-save-error/inline-edit-save-error-example';
import { InlineEditSaveInvalidItemsExample } from './inline-edit-save-invalid-items/inline-edit-save-invalid-items-example';
import { InlineEditSaveProgressExample } from './inline-edit-save-progress/inline-edit-save-progress-example';
import { InlineEditSelectExample } from './inline-edit-select/inline-edit-select-example';
import { InlineEditSelectBasicExample } from './inline-edit-select-basic/inline-edit-select-basic-example';
import { InlineEditSelectMultilineExample } from './inline-edit-select-multiline/inline-edit-select-multiline-example';
import { InlineEditUnfilledExample } from './inline-edit-unfilled/inline-edit-unfilled-example';
import { InlineEditValidationExample } from './inline-edit-validation/inline-edit-validation-example';
import { InlineEditVerticalListExample } from './inline-edit-vertical-list/inline-edit-vertical-list-example';
import { InlineEditWithoutLabelExample } from './inline-edit-without-label/inline-edit-without-label-example';

export {
    InlineEditContentAlignmentExample,
    InlineEditControlsExample,
    InlineEditCustomHandlerExample,
    InlineEditCustomizedDesignExample,
    InlineEditDateTimeExample,
    InlineEditDisabledExample,
    InlineEditEditableHeaderExample,
    InlineEditHorizontalListExample,
    InlineEditMenuExample,
    InlineEditMixedListExample,
    InlineEditOnCleanExample,
    InlineEditOverviewExample,
    InlineEditPresetAsyncExample,
    InlineEditPresetsExample,
    InlineEditSaveErrorExample,
    InlineEditSaveInvalidItemsExample,
    InlineEditSaveProgressExample,
    InlineEditSelectBasicExample,
    InlineEditSelectExample,
    InlineEditSelectMultilineExample,
    InlineEditUnfilledExample,
    InlineEditValidationExample,
    InlineEditVerticalListExample,
    InlineEditWithoutLabelExample
};

const EXAMPLES = [
    InlineEditOverviewExample,
    InlineEditUnfilledExample,
    InlineEditMenuExample,
    InlineEditDisabledExample,
    InlineEditHorizontalListExample,
    InlineEditMixedListExample,
    InlineEditOnCleanExample,
    InlineEditSelectBasicExample,
    InlineEditSelectExample,
    InlineEditSelectMultilineExample,
    InlineEditValidationExample,
    InlineEditSaveProgressExample,
    InlineEditSaveErrorExample,
    InlineEditSaveInvalidItemsExample,
    InlineEditCustomHandlerExample,
    InlineEditVerticalListExample,
    InlineEditWithoutLabelExample,
    InlineEditControlsExample,
    InlineEditPresetAsyncExample,
    InlineEditPresetsExample,
    InlineEditEditableHeaderExample,
    InlineEditCustomizedDesignExample,
    InlineEditContentAlignmentExample,
    InlineEditDateTimeExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class InlineEditExamplesModule {}
