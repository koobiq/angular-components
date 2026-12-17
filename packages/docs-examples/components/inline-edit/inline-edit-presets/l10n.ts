import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the inline-edit-presets example. */
export interface ExampleTranslation {
    text: string;
    textarea: string;
    textareaValue: string;
    select: string;
    multiple: string;
    date: string;
    dateTime: string;
    treeSelect: string;
    timezone: string;
    tags: string;
    tagAutocomplete: string;
    time: string;
    timeRange: string;
    editor: string;
    reader: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        text: 'Текст',
        textarea: 'Многострочный текст',
        textareaValue: 'Короткое описание параметра.',
        select: 'Выбор',
        multiple: 'Несколько значений',
        date: 'Дата',
        dateTime: 'Дата и время',
        treeSelect: 'Иерархический список',
        timezone: 'Часовой пояс',
        tags: 'Теги',
        tagAutocomplete: 'Теги с подсказками',
        time: 'Время',
        timeRange: 'Период',
        editor: 'Редактор',
        reader: 'Читатель'
    },
    default: {
        text: 'Text',
        textarea: 'Textarea',
        textareaValue: 'A short description of the parameter.',
        select: 'Select',
        multiple: 'Multiple select',
        date: 'Date',
        dateTime: 'Date and time',
        treeSelect: 'Tree select',
        timezone: 'Timezone',
        tags: 'Tags',
        tagAutocomplete: 'Tags with suggestions',
        time: 'Time',
        timeRange: 'Time range',
        editor: 'Editor',
        reader: 'Reader'
    }
};
