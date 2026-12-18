import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    range: (min: string, max: string, step: string) => string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        range: (min, max, step) => `От ${min} до ${max} с шагом ${step}`
    },
    'en-US': {
        range: (min, max, step) => `From ${min} to ${max} in steps of ${step}`
    }
};
