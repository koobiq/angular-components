import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    label: string;
    fileRequired: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        label: 'Файлы',
        fileRequired: 'Файл обязателен'
    },
    default: {
        label: 'Files',
        fileRequired: 'File is required'
    }
};
