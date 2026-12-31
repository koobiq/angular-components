import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the tabs-min-width example. */
export interface ExampleTranslation {
    one: string;
    short: string;
    medium: string;
    long: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        one: '1',
        short: 'Вкладка',
        medium: 'Длинная вкладка',
        long: 'Очень длинная вкладка'
    },
    default: {
        one: '1',
        short: 'Tab',
        medium: 'Long tab',
        long: 'Very long tab'
    }
};
