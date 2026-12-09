import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the inline-edit-customized-design example. */
export interface ExampleTranslation {
    placeholder: string;
    link: string;
    tagsInfo: string;
    severities: string[];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        placeholder: 'Плейсхолдер',
        link: 'Ссылка',
        tagsInfo: 'Информация о тегах',
        severities: ['Критическая', 'Высокая', 'Средняя', 'Низкая']
    },
    default: {
        placeholder: 'Placeholder',
        link: 'Link',
        tagsInfo: 'Tags information',
        severities: ['Critical', 'High', 'Medium', 'Low']
    }
};
