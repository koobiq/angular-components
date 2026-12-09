import { NgModule } from '@angular/core';
import { KbqInlineEdit, KbqInlineEditMenu, KbqInlineEditPlaceholder, KbqInlineEditViewMode } from './inline-edit';
import { KbqInlineEditDate } from './presets/inline-edit-date';
import { KbqInlineEditDateTime } from './presets/inline-edit-datetime';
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
    KbqInlineEditSelectOptionTemplate,
    KbqInlineEditDate,
    KbqInlineEditDateTime
];

@NgModule({
    imports: COMPONENTS,
    exports: COMPONENTS
})
export class KbqInlineEditModule {}
