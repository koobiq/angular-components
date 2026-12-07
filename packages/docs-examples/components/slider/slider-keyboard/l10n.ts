import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    reversed: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        reversed: 'Обратная шкала'
    },
    'en-US': {
        reversed: 'Reversed scale'
    }
};
