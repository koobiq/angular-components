import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the fallback example. */
export interface ExampleTranslation {
    alt: string;
    placeholder: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        alt: 'Нет данных',
        placeholder: 'Нет изображения'
    },
    default: {
        alt: 'No data',
        placeholder: 'No picture'
    }
};
