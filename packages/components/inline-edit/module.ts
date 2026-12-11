import { NgModule } from '@angular/core';
import { KbqInlineEdit, KbqInlineEditMenu, KbqInlineEditPlaceholder, KbqInlineEditViewMode } from './inline-edit';
import { KbqInlineEditDate } from './presets/inline-edit-date';
import { KbqInlineEditDateTime } from './presets/inline-edit-datetime';
import { KbqInlineEditSelect } from './presets/inline-edit-select';
import { KbqInlineEditText } from './presets/inline-edit-text';
import { KbqInlineEditTextarea } from './presets/inline-edit-textarea';

const COMPONENTS = [
    KbqInlineEdit,
    KbqInlineEditPlaceholder,
    KbqInlineEditMenu,
    KbqInlineEditViewMode,
    KbqInlineEditText,
    KbqInlineEditTextarea,
    KbqInlineEditSelect,
    KbqInlineEditDate,
    KbqInlineEditDateTime
];

@NgModule({
    imports: COMPONENTS,
    exports: COMPONENTS
})
export class KbqInlineEditModule {}
