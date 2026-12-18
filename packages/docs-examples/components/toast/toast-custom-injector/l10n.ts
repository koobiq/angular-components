import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the toast-custom-injector example. */
export interface ExampleTranslation {
    showToast: string;
    title: string;
    providerValue: string;
    close: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        showToast: 'Показать тост',
        title: 'Кастомный тост с инжектором потребителя',
        providerValue: 'Значение из локального провайдера: отчёт #42',
        close: 'Закрыть'
    },
    default: {
        showToast: 'Show toast',
        title: 'Custom toast with consumer injector',
        providerValue: 'Value from local provider: report #42',
        close: 'Close'
    }
};
