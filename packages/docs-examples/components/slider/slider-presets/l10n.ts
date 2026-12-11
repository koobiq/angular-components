import type { Translations } from '@koobiq/docs-examples/i18n';

export interface ExampleTranslation {
    interval: string;
    times: string[];
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    default: {
        interval: 'Автоблокировка',
        times: ['Никогда', '1 мин', '15 мин', '30 мин', '1 ч', '3 ч']
    },
    'en-US': {
        interval: 'Auto-lock',
        times: ['Never', '1 min', '15 min', '30 min', '1 hr', '3 hrs']
    }
};
