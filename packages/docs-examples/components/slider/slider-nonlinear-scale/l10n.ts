import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    zoom: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        zoom: 'Увеличение изображения'
    },
    'en-US': {
        zoom: 'Image zoom'
    }
};
