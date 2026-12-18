import { NgModule } from '@angular/core';
import { KbqInlineEdit, KbqInlineEditMenu, KbqInlineEditPlaceholder, KbqInlineEditViewMode } from './inline-edit';
import { KbqInlineEditDate } from './presets/inline-edit-date';
import { KbqInlineEditDateTime } from './presets/inline-edit-datetime';
import { KbqInlineEditDatetimeControl } from './presets/inline-edit-datetime-control';
import { KbqInlineEditFile } from './presets/inline-edit-file';
import { KbqInlineEditSelect } from './presets/inline-edit-select';
import { KbqInlineEditTagList } from './presets/inline-edit-tag-list';
import { KbqInlineEditText } from './presets/inline-edit-text';
import { KbqInlineEditTextarea } from './presets/inline-edit-textarea';
import { KbqInlineEditTimeRange } from './presets/inline-edit-time-range';
import { KbqInlineEditTimepicker } from './presets/inline-edit-timepicker';
import { KbqInlineEditTimezone } from './presets/inline-edit-timezone';
import { KbqInlineEditTreeSelect } from './presets/inline-edit-tree-select';

const COMPONENTS = [
    KbqInlineEdit,
    KbqInlineEditPlaceholder,
    KbqInlineEditMenu,
    KbqInlineEditViewMode,
    KbqInlineEditText,
    KbqInlineEditTextarea,
    KbqInlineEditSelect,
    KbqInlineEditDate,
    KbqInlineEditDateTime,
    KbqInlineEditDatetimeControl,
    KbqInlineEditFile,
    KbqInlineEditTagList,
    KbqInlineEditTreeSelect,
    KbqInlineEditTimezone,
    KbqInlineEditTimepicker,
    KbqInlineEditTimeRange
];

@NgModule({
    imports: COMPONENTS,
    exports: COMPONENTS
})
export class KbqInlineEditModule {}
