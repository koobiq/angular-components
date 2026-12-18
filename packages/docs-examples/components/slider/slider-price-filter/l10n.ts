import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    priceLimit: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        priceLimit: 'Цена до'
    },
    'en-US': {
        priceLimit: 'Maximum price'
    }
};
