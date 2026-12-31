import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the tabs-long-short-text example. */
export interface ExampleTranslation {
    short: string;
    long: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        short: 'Вкладка',
        long: 'Очень-очень-очень длинный заголовок вкладки'
    },
    default: {
        short: 'Tab',
        long: 'A very very very very long label of the tab'
    }
};
