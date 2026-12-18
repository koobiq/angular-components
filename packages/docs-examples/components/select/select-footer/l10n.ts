import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the select-footer example. */
export interface ExampleTranslation {
    action: string;
    caption: string;
    link: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        action: 'Действие',
        caption: 'Подпись',
        link: 'Ссылка'
    },
    default: {
        action: 'Action',
        caption: 'Caption',
        link: 'Link'
    }
};
