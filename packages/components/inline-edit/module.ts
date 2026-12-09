import { NgModule } from '@angular/core';
import { KbqInlineEdit, KbqInlineEditMenu, KbqInlineEditPlaceholder, KbqInlineEditViewMode } from './inline-edit';
import { KbqInlineEditInput } from './presets/inline-edit-input';
import { KbqInlineEditSelect, KbqInlineEditSelectOptionTemplate } from './presets/inline-edit-select';
import { KbqInlineEditTextarea } from './presets/inline-edit-textarea';

const COMPONENTS = [
    KbqInlineEdit,
    KbqInlineEditPlaceholder,
    KbqInlineEditMenu,
    KbqInlineEditViewMode,
    KbqInlineEditInput,
    KbqInlineEditTextarea,
    KbqInlineEditSelect,
    KbqInlineEditSelectOptionTemplate
];

@NgModule({
    imports: COMPONENTS,
    exports: COMPONENTS
})
export class KbqInlineEditModule {}
