import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    priceLimit: string;
    landmarks: Partial<Record<number, string>>;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        priceLimit: 'Цена до',
        landmarks: { 0: '0', 10_000: '10\u00a0000', 100_000: '100\u00a0000', 1_000_000: '1\u00a0000\u00a0000' }
    },
    'en-US': {
        priceLimit: 'Maximum price',
        landmarks: { 0: '0', 10_000: '10,000', 100_000: '100,000', 1_000_000: '1,000,000' }
    }
};
