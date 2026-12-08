import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    range: string;
    bounds: [string, string];
    currency: string;
    formatPrice: (amount: string) => string;
    landmarks: Partial<Record<number, string>>;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        range: 'Диапазон цен',
        bounds: ['Цена от', 'Цена до'],
        currency: '₽',
        formatPrice: (amount) => `${amount}\u00a0₽`,
        landmarks: { 0: '0 ₽', 10_000: '10 тыс. ₽', 100_000: '100 тыс. ₽', 1_000_000: '1 млн ₽' }
    },
    'en-US': {
        range: 'Price range',
        bounds: ['Minimum price', 'Maximum price'],
        currency: '$',
        formatPrice: (amount) => `$${amount}`,
        landmarks: { 0: '$0', 10_000: '$10k', 100_000: '$100k', 1_000_000: '$1m' }
    }
};
