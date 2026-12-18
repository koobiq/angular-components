import type { Translations } from '@koobiq/docs-examples/i18n';

/** Text of the sidepanel-disable-close example. */
export interface ExampleTranslation {
    body: string;
    close: string;
    open: string;
    sidepanel: string;
}

export const TRANSLATIONS: Translations<ExampleTranslation> = {
    'ru-RU': {
        body: 'Подложка и клавиша Escape не закрывают эту сайдпанель. Кнопка ниже и крестик в заголовке закрывают.',
        close: 'Закрыть',
        open: 'Открыть',
        sidepanel: 'Панель'
    },
    default: {
        body: 'The backdrop and the Escape key do not close this sidepanel. The button below and the close icon in the header do.',
        close: 'Close',
        open: 'Open',
        sidepanel: 'Sidepanel'
    }
};
