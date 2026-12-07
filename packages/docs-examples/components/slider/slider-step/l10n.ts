import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    min: string;
    max: string;
    step: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        min: 'Минимум',
        max: 'максимум',
        step: 'шаг'
    },
    'en-US': {
        min: 'Minimum',
        max: 'maximum',
        step: 'step'
    }
};
