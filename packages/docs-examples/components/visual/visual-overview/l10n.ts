import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text alternative of the overview picture. */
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
