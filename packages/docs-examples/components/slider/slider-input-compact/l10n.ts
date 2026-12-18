import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    price: string;
    range: string;
    bounds: string[];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        price: 'Цена, ₽',
        range: 'Диапазон цен, ₽',
        bounds: ['Минимальная цена', 'Максимальная цена']
    },
    'en-US': {
        price: 'Price, $',
        range: 'Price range, $',
        bounds: ['Minimum price', 'Maximum price']
    }
};
