import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    hue: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        hue: 'Цветовой тон'
    },
    'en-US': {
        hue: 'Hue'
    }
};
