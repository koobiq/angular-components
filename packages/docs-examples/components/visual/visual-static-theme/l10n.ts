import type { Translations } from '@koobiq/docs-examples/i18n';

/** Labels of the static-theme example. */
export interface ExampleTranslation {
    alt: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        alt: 'Нет данных'
    },
    default: {
        alt: 'No data'
    }
};
