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
    dateTimeCombined: string;
    treeSelect: string;
    treeSelectMultiple: string;
    timezone: string;
    tags: string;
    tagAutocomplete: string;
    time: string;
    timeRange: string;
    file: string;
    editor: string;
    reader: string;
    admin: string;
    owner: string;
    maintainer: string;
    developer: string;
    designer: string;
    analyst: string;
    reviewer: string;
    guest: string;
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
        dateTimeCombined: 'Дата и время, единое поле',
        treeSelect: 'Иерархический список',
        treeSelectMultiple: 'Иерархический список, несколько значений',
        timezone: 'Часовой пояс',
        tags: 'Теги',
        tagAutocomplete: 'Теги с подсказками',
        time: 'Время',
        timeRange: 'Период',
        file: 'Файл',
        editor: 'Редактор',
        reader: 'Читатель',
        admin: 'Администратор',
        owner: 'Владелец',
        maintainer: 'Сопровождающий',
        developer: 'Разработчик',
        designer: 'Дизайнер',
        analyst: 'Аналитик',
        reviewer: 'Ревьюер',
        guest: 'Гость'
    },
    default: {
        text: 'Text',
        textarea: 'Textarea',
        textareaValue: 'A short description of the parameter.',
        select: 'Select',
        multiple: 'Multiple select',
        date: 'Date',
        dateTime: 'Date and time',
        dateTimeCombined: 'Combined date and time',
        treeSelect: 'Tree select',
        treeSelectMultiple: 'Tree select, multiple',
        timezone: 'Timezone',
        tags: 'Tags',
        tagAutocomplete: 'Tags with suggestions',
        time: 'Time',
        timeRange: 'Time range',
        file: 'File',
        editor: 'Editor',
        reader: 'Reader',
        admin: 'Admin',
        owner: 'Owner',
        maintainer: 'Maintainer',
        developer: 'Developer',
        designer: 'Designer',
        analyst: 'Analyst',
        reviewer: 'Reviewer',
        guest: 'Guest'
    }
};
