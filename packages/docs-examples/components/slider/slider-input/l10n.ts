import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    volume: string;
    volumeBounds: string[];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        volume: 'Громкость',
        volumeBounds: ['Минимальная громкость', 'Максимальная громкость']
    },
    'en-US': {
        volume: 'Volume',
        volumeBounds: ['Minimum volume', 'Maximum volume']
    }
};
