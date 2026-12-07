import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    volume: string;
    volumeBounds: string[];
    price: string;
    range: string;
    bounds: string[];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        volume: 'Громкость',
        volumeBounds: ['Минимальная громкость', 'Максимальная громкость'],
        price: 'Цена, ₽',
        range: 'Диапазон цен',
        bounds: ['Минимальная цена', 'Максимальная цена']
    },
    'en-US': {
        volume: 'Volume',
        volumeBounds: ['Minimum volume', 'Maximum volume'],
        price: 'Price, $',
        range: 'Price range',
        bounds: ['Minimum price', 'Maximum price']
    }
};
