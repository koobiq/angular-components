import { NgModule } from '@angular/core';
import { TagAutocompleteCleanerWithDisabledExample } from './tag-autocomplete-cleaner-with-disabled/tag-autocomplete-cleaner-with-disabled-example';
import { TagAutocompleteCopyExample } from './tag-autocomplete-copy/tag-autocomplete-copy-example';
import { TagAutocompleteDraggableExample } from './tag-autocomplete-draggable/tag-autocomplete-draggable-example';
import { TagAutocompleteEditableExample } from './tag-autocomplete-editable/tag-autocomplete-editable-example';
import { TagAutocompleteOnpasteOffExample } from './tag-autocomplete-onpaste-off/tag-autocomplete-onpaste-off-example';
import { TagAutocompleteOptionOperationsExample } from './tag-autocomplete-option-operations/tag-autocomplete-option-operations-example';
import { TagAutocompleteOverviewExample } from './tag-autocomplete-overview/tag-autocomplete-overview-example';
import { TagAutocompleteRelativeToCaretExample } from './tag-autocomplete-relative-to-caret/tag-autocomplete-relative-to-caret-example';
import { TagAutocompleteRemovableExample } from './tag-autocomplete-removable/tag-autocomplete-removable-example';
import { TagAutocompleteSearchExample } from './tag-autocomplete-search/tag-autocomplete-search-example';
import { TagAutocompleteWithFormControlValidatorsExample } from './tag-autocomplete-with-form-control-validators/tag-autocomplete-with-form-control-validators-example';
import { TagDisabledExample } from './tag-disabled/tag-disabled-example';
import { TagEditableExample } from './tag-editable/tag-editable-example';
import { TagEditableWithValidationExample } from './tag-editable-with-validation/tag-editable-with-validation-example';
import { TagFillAndStyleExample } from './tag-fill-and-style/tag-fill-and-style-example';
import { TagInputCleanerWithDisabledExample } from './tag-input-cleaner-with-disabled/tag-input-cleaner-with-disabled-example';
import { TagInputCopyExample } from './tag-input-copy/tag-input-copy-example';
import { TagInputDraggableExample } from './tag-input-draggable/tag-input-draggable-example';
import { TagInputEditableExample } from './tag-input-editable/tag-input-editable-example';
import { TagInputOnpasteOffExample } from './tag-input-onpaste-off/tag-input-onpaste-off-example';
import { TagInputOverviewExample } from './tag-input-overview/tag-input-overview-example';
import { TagInputRemovableExample } from './tag-input-removable/tag-input-removable-example';
import { TagInputWithFormControlValidatorsExample } from './tag-input-with-form-control-validators/tag-input-with-form-control-validators-example';
import { TagListDraggableExample } from './tag-list-draggable/tag-list-draggable-example';
import { TagListEditableExample } from './tag-list-editable/tag-list-editable-example';
import { TagListOverviewExample } from './tag-list-overview/tag-list-overview-example';
import { TagListRemovableExample } from './tag-list-removable/tag-list-removable-example';
import { TagLongTextExample } from './tag-long-text/tag-long-text-example';
import { TagOverviewExample } from './tag-overview/tag-overview-example';
import { TagRemovableExample } from './tag-removable/tag-removable-example';
import { TagSelectableExample } from './tag-selectable/tag-selectable-example';
import { TagWithIconExample } from './tag-with-icon/tag-with-icon-example';

export {
    TagAutocompleteCleanerWithDisabledExample,
    TagAutocompleteCopyExample,
    TagAutocompleteDraggableExample,
    TagAutocompleteEditableExample,
    TagAutocompleteOnpasteOffExample,
    TagAutocompleteOptionOperationsExample,
    TagAutocompleteOverviewExample,
    TagAutocompleteRelativeToCaretExample,
    TagAutocompleteRemovableExample,
    TagAutocompleteSearchExample,
    TagAutocompleteWithFormControlValidatorsExample,
    TagDisabledExample,
    TagEditableExample,
    TagEditableWithValidationExample,
    TagFillAndStyleExample,
    TagInputCleanerWithDisabledExample,
    TagInputCopyExample,
    TagInputDraggableExample,
    TagInputEditableExample,
    TagInputOnpasteOffExample,
    TagInputOverviewExample,
    TagInputRemovableExample,
    TagInputWithFormControlValidatorsExample,
    TagListDraggableExample,
    TagListEditableExample,
    TagListOverviewExample,
    TagListRemovableExample,
    TagLongTextExample,
    TagOverviewExample,
    TagRemovableExample,
    TagSelectableExample,
    TagWithIconExample
};

const EXAMPLES = [
    TagOverviewExample,
    TagFillAndStyleExample,
    TagLongTextExample,
    TagInputOverviewExample,
    TagInputCopyExample,
    TagListOverviewExample,
    TagAutocompleteOverviewExample,
    TagAutocompleteCopyExample,
    TagAutocompleteRelativeToCaretExample,
    TagAutocompleteSearchExample,
    TagAutocompleteOptionOperationsExample,
    TagInputOnpasteOffExample,
    TagAutocompleteOnpasteOffExample,
    TagInputWithFormControlValidatorsExample,
    TagAutocompleteWithFormControlValidatorsExample,
    TagDisabledExample,
    TagWithIconExample,
    TagRemovableExample,
    TagListRemovableExample,
    TagEditableExample,
    TagListEditableExample,
    TagInputEditableExample,
    TagEditableWithValidationExample,
    TagInputRemovableExample,
    TagListDraggableExample,
    TagInputDraggableExample,
    TagAutocompleteDraggableExample,
    TagAutocompleteEditableExample,
    TagAutocompleteRemovableExample,
    TagAutocompleteCleanerWithDisabledExample,
    TagInputCleanerWithDisabledExample,
    TagSelectableExample
];

@NgModule({
    imports: EXAMPLES,
    exports: EXAMPLES
})
export class TagExamplesModule {}
