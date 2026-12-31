import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text shown by the inline-edit examples. Person names, role ids and permission ids stay as-is. */
export interface ExampleTranslation {
    placeholder: string;
    name: string;
    description: string;
    serverResponseTime: string;
    email: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        placeholder: 'Плейсхолдер',
        name: 'Имя',
        description: 'Описание',
        serverResponseTime: 'Время ответа сервера',
        email: 'Email'
    },
    default: {
        placeholder: 'Placeholder',
        name: 'Name',
        description: 'Description',
        serverResponseTime: 'Server response time',
        email: 'Email'
    }
};
